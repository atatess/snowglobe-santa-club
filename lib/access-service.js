import { createRemoteJWKSet, jwtVerify } from 'jose'
import { randomUUID } from 'node:crypto'
import { digest } from './game.js'
import {
  origin,
  clientId,
  lifetime,
  random,
  isRoom,
  isKey,
  verifiedIdentity,
  sessionFor,
  seal,
  profile,
  authorized,
  linkRecord,
} from './access.js'
import { fingerprint } from '../src/transfer.js'

const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
const SID = '__Host-sg-session',
  NONCE = '__Host-sg-challenge'
const duration = 180000
const limits = new Map()
function limit(req, kind) {
  const ip = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || 'local'
  const id = digest(ip + ':' + kind),
    slot = Math.floor(Date.now() / 600000)
  if (limits.size > 4096) limits.clear()
  let entry = limits.get(id)
  if (entry?.slot !== slot) limits.set(id, (entry = { slot, count: 0 }))
  return ++entry.count > ({ receive: 20, login: 40, check: 480, status: 400 }[kind] || 100)
}
function cookie(name, value, seconds = 0) {
  return name + '=' + value + '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' + seconds
}
function reply(data, ...cookies) {
  const res = Response.json(data, { headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } })
  for (const item of cookies) res.headers.append('Set-Cookie', item)
  return res
}
function ensure(ok, reason = 'invalid') {
  if (!ok) throw Error(reason)
}
async function stream(run, id, watch = false) {
  const reader = run.getReadable({ startIndex: -1 }).getReader()
  let timer
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), watch ? 12500 : 16500)
  })
  try {
    while (true) {
      const chunk = await Promise.race([reader.read(), timeout])
      if (!chunk && watch) return null
      ensure(chunk, 'network')
      ensure(!chunk.done, 'expired')
      const s = chunk.value
      if (s && (!watch || s.packet) && (!id || Object.hasOwn(s.receipts, id))) return s
    }
  } finally {
    clearTimeout(timer)
    reader.cancel().catch(() => {})
  }
}
export function accessHandler({ getHookByToken, getRun, resumeHook, start, access }) {
  async function lookup(token) {
    try {
      const hook = await getHookByToken(token)
      if (hook) return getRun(hook.runId)
    } catch (e) {
      if (!e.name?.includes('NotFound') && e.status !== 404 && !String(e.message).includes('not found'))
        throw e
    }
  }
  async function find(token, initial = null, missing = 'auth') {
    let run = await lookup(token)
    if (run && initial?.type === 'pair') throw Error('expired')
    if (!run && initial) {
      const started = await start(access, [{ ...initial, token, receipts: {} }])
      // Use only the winner of the unique hook, including on simultaneous first sign-ins.
      try {
        await stream(started)
      } catch (e) {
        if (e.message === 'network') throw e
      }
      run = await lookup(token)
      ensure(run, 'network')
      if (initial.type === 'pair') ensure(run.runId === started.runId, 'expired')
    }
    ensure(run, missing)
    const state = await stream(run)
    ensure(state.token === token && state.expires > Date.now(), missing)
    return { state, run, token }
  }
  async function change(ctx, cmd) {
    const request = randomUUID()
    await resumeHook(ctx.token, { ...cmd, request })
    const s = await stream(ctx.run, request)
    ensure(s.receipts[request] === true, s.receipts[request])
    return s
  }
  const base64 = (s, len) => typeof s === 'string' && s.length === len && /^[A-Za-z0-9+/]+=*$/.test(s)
  async function pair(d) {
    const { kind, code, pub, packet, receiver } = d
    ensure(typeof code === 'string' && /^[A-HJ-NP-Z2-9]{10}$/.test(code), 'expired')
    const token = 'sg-pair-v1-' + code
    if (kind === 'receive') {
      ensure(base64(pub, 88) && (await fingerprint(pub)) === code && isKey(receiver))
      const expires = Date.now() + duration
      await find(token, { type: 'pair', pub, expires, hash: digest(receiver) })
      return reply({ expires })
    }
    const ctx = await find(token, null, 'expired')
    const s = ctx.state
    if (kind === 'check') {
      ensure(isKey(receiver) && s.hash === digest(receiver), 'expired')
      const result = s.packet ? s : await stream(ctx.run, null, true)
      ensure(s.expires > Date.now(), 'expired')
      return reply({ packet: result?.packet || null })
    }
    ensure(!s.packet, 'expired')
    if (kind === 'lookup') return reply({ pub: s.pub, expires: s.expires })
    ensure(
      kind === 'send' &&
        base64(packet?.pub, 88) &&
        base64(packet.iv, 16) &&
        typeof packet.body === 'string' &&
        packet.body.length <= 400 &&
        base64(packet.body, packet.body.length),
    )
    await change(ctx, { kind, packet: { iv: packet.iv, pub: packet.pub, body: packet.body } })
    return reply({ ok: true })
  }
  async function login(d, nonce) {
    ensure(typeof d.credential === 'string' && nonce?.length === 64, 'auth')
    let identity
    try {
      const { payload } = await jwtVerify(d.credential, keys, {
        algorithms: ['RS256'],
        issuer: ['accounts.google.com', 'https://accounts.google.com'],
        audience: clientId,
        requiredClaims: ['exp', 'iat', 'sub', 'nonce'],
        maxTokenAge: '10m',
        clockTolerance: 10,
      })
      identity = verifiedIdentity(payload, nonce)
    } catch {
      throw Error('auth')
    }
    const ctx = await find('sg-account-v1-' + identity.id, {
      type: 'profile',
      expires: Date.now() + 410 * 86400000,
    })
    const session = sessionFor(ctx.state, identity)
    const next = await change(ctx, {
      kind: 'login',
      generation: digest(ctx.state.seed),
      hash: session.hash,
      email: seal(session.key, 'email', identity.email),
    })
    return reply(profile(next, session), cookie(SID, session.cookie, lifetime), cookie(NONCE, ''))
  }
  async function account(d, raw) {
    const { kind, code, key } = d
    if (!raw && kind === 'status') return reply({ rooms: {} })
    if (!raw && kind === 'logout') return reply({ rooms: {} }, cookie(SID, ''))
    ensure(typeof raw === 'string' && /^[a-f0-9]{64}\.[a-f0-9]{64}\.[a-f0-9]{64}$/.test(raw), 'auth')
    const [id, , material] = raw.split('.'),
      session = { key: material, hash: digest(raw) }
    const ctx = await find('sg-account-v1-' + id)
    ensure(authorized(ctx.state, session.hash), 'auth')
    if (kind === 'status') return reply(profile(ctx.state, session))
    ensure(d.device === session.hash.slice(0, 20), 'changedUser')
    const cmd = { kind, hash: session.hash }
    if (kind === 'logout' || kind === 'clear') {
      await change(ctx, cmd)
      return reply({ rooms: {} }, cookie(SID, ''), cookie(NONCE, ''))
    }
    ensure(isRoom(code))
    cmd.slot = digest(id + ':' + code)
    if (kind === 'link') {
      ensure(isKey(key))
      const run = await lookup('snow-' + code)
      ensure(run, 'closed')
      const data = linkRecord(await stream(run), code, key)
      cmd.box = seal(session.key, cmd.slot, data)
      cmd.owner = digest(id + ':' + key)
      cmd.until = Date.parse(data.date) + 31 * 86400000
    } else ensure(kind === 'forget')
    return reply(profile(await change(ctx, cmd), session))
  }
  return async function POST(req) {
    let kind
    try {
      const h = req.headers
      ensure(
        h.get('origin') === origin ||
          (process.env.NODE_ENV === 'development' && h.get('origin') === new URL(req.url).origin),
      )
      ensure(
        h.get('content-type')?.split(';')[0] === 'application/json' &&
          Number(h.get('content-length')) <= 12000,
      )
      const raw = await req.text()
      ensure(raw.length <= 12000)
      const d = JSON.parse(raw)
      kind = d?.kind
      ensure(
        [
          'challenge',
          'login',
          'status',
          'logout',
          'clear',
          'link',
          'forget',
          'receive',
          'lookup',
          'send',
          'check',
        ].includes(kind),
      )
      ensure(!limit(req, kind), 'slow')
      if (['receive', 'lookup', 'send', 'check'].includes(kind)) return await pair(d)
      const cookies = Object.fromEntries((h.get('cookie') || '').split(/;\s*/).map((s) => s.split('=')))
      if (kind === 'challenge') {
        const nonce = random()
        return reply({ nonce, clientId }, cookie(NONCE, nonce, 600))
      }
      if (kind === 'login') return await login(d, cookies[NONCE])
      return await account(d, cookies[SID])
    } catch (e) {
      if (e.message === 'auth' && kind !== 'login') {
        return reply(
          kind === 'status' || kind === 'logout' ? { rooms: {} } : { error: 'auth' },
          cookie(SID, ''),
        )
      }
      const error = [
        'invalid',
        'slow',
        'auth',
        'conflict',
        'closed',
        'missing',
        'expired',
        'roomLimit',
        'changedUser',
      ].includes(e.message)
        ? e.message
        : 'network'
      if (error === 'network') console.error('Access request failed', kind, e.name)
      return reply({ error })
    }
  }
}
