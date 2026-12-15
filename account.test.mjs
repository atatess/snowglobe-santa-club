import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPair, exportJWK, SignJWT } from 'jose'
import { accessHandler } from './lib/access-service.js'
import { clientId, newState, origin, update } from './lib/access.js'
import { create, digest } from './lib/game.js'

// The test process is isolated from the deployment. Real JWT validation runs
// against a fresh local RSA key. No Google or Vercel requests leave this test.
test('sign-in API verifies signatures, binds cookies and restores a saved group across browsers', async (t) => {
  const { publicKey, privateKey } = await generateKeyPair('RS256')
  const badKey = (await generateKeyPair('RS256')).privateKey
  const jwk = { ...(await exportJWK(publicKey)), kid: 'test', alg: 'RS256', use: 'sig' }
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(String(url), 'https://www.googleapis.com/oauth2/v3/certs')
    return Response.json({ keys: [jwk] })
  })
  const runs = new Map()
  function saveRun(token, state) {
    const run = {
      runId: token,
      state,
      getReadable() {
        return new ReadableStream({
          start(c) {
            c.enqueue(structuredClone(state))
            c.close()
          },
        })
      },
    }
    runs.set(token, run)
    return run
  }
  const post = accessHandler({
    getHookByToken: (id) => runs.get(id),
    getRun: (id) => runs.get(id),
    start: (_, [s]) => saveRun(s.token, { ...s, ...newState() }),
    resumeHook: (token, c) => {
      const { state } = runs.get(token)
      state.receipts[c.request] = update(state, c)
    },
  })
  const call = async (data, cookie = '', from = origin) => {
    const res = await post(
      new Request(origin + '/api/access', {
        method: 'POST',
        headers: { origin: from, cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    )
    const [first] = res.headers.getSetCookie()
    return { data: await res.json(), cookie: first?.split(';')[0], first }
  }
  const challenge = () => call({ kind: 'challenge' })
  const token = (nonce, overrides = {}, key = privateKey) =>
    new SignJWT({
      iss: 'https://accounts.google.com',
      sub: '1',
      aud: clientId,
      nonce,
      email: 'tester@example.com',
      email_verified: true,
      ...overrides,
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'test' })
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(key)
  const login = async (c, claims, key) =>
    call({ kind: 'login', credential: await token(c.data.nonce, claims, key) }, c.cookie)
  const a = await challenge()
  assert.ok(a.first.includes('HttpOnly') && a.first.includes('Secure') && a.first.includes('SameSite=Strict'))
  assert.equal((await login(a, {}, badKey)).data.error, 'auth')
  for (const claims of [{ nonce: 'other' }, { aud: 'other' }, { iss: 'other' }, { email_verified: false }]) {
    assert.equal((await login(a, claims)).data.error, 'auth')
  }
  const pc = await login(a)
  assert.equal(pc.data.email, 'tester@example.com')
  assert.ok(pc.first.includes('HttpOnly') && pc.first.includes('Secure') && pc.first.startsWith('__Host-'))
  const key = 'b'.repeat(48)
  const group = create({
    title: 'Cookie workshop',
    name: 'Host',
    hash: digest(key),
    date: new Date().toISOString().slice(0, 10),
  })
  saveRun('snow-' + group.code, group)
  const link = { kind: 'link', device: pc.data.device, key, code: group.code }
  assert.equal((await call({ ...link, key: 'f'.repeat(48) }, pc.cookie)).data.error, 'missing')
  assert.equal((await call(link, pc.cookie)).data.rooms[group.code].key, key)
  const mobile = await login(await challenge())
  assert.ok(mobile.cookie !== pc.cookie)
  assert.equal(mobile.data.rooms[group.code].key, key)
  const other = await login(await challenge(), { sub: '2' })
  assert.deepEqual(other.data.rooms, {})
  assert.equal((await call({ kind: 'status' }, pc.cookie, 'https://example.org')).data.error, 'invalid')
  assert.equal(
    (await call({ kind: 'logout', device: pc.data.device }, mobile.cookie)).data.error,
    'changedUser',
  )
  await call({ kind: 'logout', device: pc.data.device }, pc.cookie)
  assert.deepEqual((await call({ kind: 'status' }, pc.cookie)).data, { rooms: {} })
  assert.equal((await call({ kind: 'status' }, mobile.cookie)).data.rooms[group.code].key, key)
  await call({ kind: 'clear', device: mobile.data.device }, mobile.cookie)
  assert.deepEqual((await login(await challenge())).data.rooms, {})
})
