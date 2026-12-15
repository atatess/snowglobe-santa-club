import { randomBytes, createHmac, createCipheriv, createDecipheriv } from 'node:crypto'
import { digest } from './game.js'

export const origin = 'https://snowglobe-santa-club.vercel.app'
export const clientId = '48223830603-3v26pai1dm9ml9vhbllvq7qk85c2pgob.apps.googleusercontent.com'
export const lifetime = 30 * 86400
export const random = () => randomBytes(32).toString('hex')
export const isRoom = (code) => typeof code === 'string' && /^[A-Z2-9]{9}$/.test(code)
export const isKey = (key) => typeof key === 'string' && /^[a-f0-9]{48}$/.test(key)

export function verifiedIdentity(payload, nonce) {
  if (
    !nonce ||
    payload.nonce !== nonce ||
    !payload.sub ||
    typeof payload.sub !== 'string' ||
    !payload.email ||
    payload.email_verified !== true ||
    (payload.azp && payload.azp !== clientId)
  )
    throw Error('auth')
  return { id: digest('snowglobe-google-v1:' + payload.sub), subject: payload.sub, email: payload.email }
}
// A different random session on each device. Only its hash enters the workflow.
// The Google subject never enters storage, even in the encrypted address book.
export function sessionFor(s, identity) {
  const key = createHmac('sha256', Buffer.from(s.seed, 'hex'))
    .update('vault-v1:' + identity.subject)
    .digest('hex')
  const cookie = [identity.id, random(), key].join('.')
  return { cookie, key, hash: digest(cookie) }
}
export function seal(key, context, data) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(key, 'hex'), iv)
  cipher.setAAD(Buffer.from(context))
  const body = Buffer.concat([cipher.update(JSON.stringify(data), 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url')
}
export function open(key, context, box) {
  const bytes = Buffer.from(box, 'base64url')
  const cipher = createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), bytes.subarray(0, 12))
  cipher.setAAD(Buffer.from(context))
  cipher.setAuthTag(bytes.subarray(12, 28))
  return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString())
}

export function newState() {
  return { seed: random(), sessions: {}, rooms: {}, receipts: {} }
}
export function authorized(s, hash, now = Date.now()) {
  return !!hash && Object.hasOwn(s.sessions, hash) && s.sessions[hash].until > now
}
export function update(s, c, now = Date.now()) {
  if (now >= s.expires) return 'expired'
  if (s.type === 'pair') {
    if (s.packet) return 'expired'
    s.packet = c.packet
    return true
  }
  for (const [hash, session] of Object.entries(s.sessions)) if (session.until <= now) delete s.sessions[hash]
  for (const [id, room] of Object.entries(s.rooms)) if (room.until <= now) delete s.rooms[id]
  if (c.kind === 'login') {
    if (c.generation !== digest(s.seed)) return 'auth'
    s.expires = now + 410 * 86400000
    s.sessions[c.hash] = { until: now + lifetime * 1000, email: c.email }
    if (Object.keys(s.sessions).length > 12) delete s.sessions[Object.keys(s.sessions)[0]]
    return true
  }
  if (!authorized(s, c.hash, now)) return 'auth'
  if (c.kind === 'logout') delete s.sessions[c.hash]
  else if (c.kind === 'clear') Object.assign(s, newState(), { receipts: s.receipts })
  else if (c.kind === 'forget') delete s.rooms[c.slot]
  else if (c.kind === 'link') {
    if (s.rooms[c.slot] && s.rooms[c.slot].owner !== c.owner) return 'conflict'
    if (!s.rooms[c.slot] && Object.keys(s.rooms).length >= 48) return 'roomLimit'
    s.rooms[c.slot] = { box: c.box, owner: c.owner, until: c.until }
  } else return 'invalid'
  return true
}
export function profile(s, session) {
  if (!authorized(s, session.hash)) throw Error('auth')
  const rooms = {}
  for (const [slot, record] of Object.entries(s.rooms)) {
    if (record.until <= Date.now()) continue
    const { code, ...data } = open(session.key, slot, record.box)
    rooms[code] = data
  }
  return {
    email: open(session.key, 'email', s.sessions[session.hash].email),
    rooms,
    device: session.hash.slice(0, 20),
  }
}
export function linkRecord(s, code, key) {
  const me = s.members.find((m) => m.hash === digest(key))
  if (!me || s.code !== code || s.closed || !isRoom(code) || !isKey(key)) throw Error('missing')
  return { code, key, title: s.title, name: me.name, date: s.date }
}
