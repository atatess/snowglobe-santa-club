import { randomInt, randomBytes, createHash } from 'node:crypto'
const ids = 'BCDFGHJKMNPQRSTVWXYZ23456789'
export const makeCode = () => Array.from({ length: 9 }, () => ids[randomInt(ids.length)]).join('')
export const digest = (s) => createHash('sha256').update(s).digest('hex')
const clean = (v, n = 25) =>
  typeof v === 'string'
    ? v
        .normalize('NFC')
        .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ')
        .trim()
        .slice(0, n)
    : ''
const wish = (v) =>
  typeof v === 'string'
    ? v
        .slice(0, 480)
        .split('\n')
        .map((s) => clean(s, 480))
        .join('\n')
        .trim()
    : ''
const member = (cmd) => ({
  id: randomBytes(8).toString('hex'),
  hash: cmd.hash,
  name: clean(cmd.name),
  wish: wish(cmd.wish),
})
const dateOK = (d) =>
  /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d &&
  Date.parse(d) > Date.now() - 2 * 86400000 &&
  Date.parse(d) < Date.now() + 365 * 86400000
export function create(cmd) {
  const host = member(cmd),
    title = clean(cmd.title, 45)
  if (!title || !host.name || !dateOK(cmd.date)) return null
  return {
    code: makeCode(),
    title,
    date: cmd.date,
    budget: clean(cmd.budget, 30),
    members: [host],
    matches: null,
    notes: {},
    revision: 1,
    receipts: {},
  }
}
const shuffled = (a) => {
  const list = a.slice()
  for (let i = list.length - 1; i > 0; i--) {
    let j = randomInt(i + 1)
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}
export function match(ids, pairs = []) {
  const ok = (a, b) => a !== b && !pairs.some(([x, y]) => (a === x && b === y) || (a === y && b === x))
  // Rejection sampling gives each valid permutation equal odds.
  for (let i = 0; i < 128; i++) {
    const order = shuffled(ids)
    if (order.every((b, j) => ok(ids[j], b))) return Object.fromEntries(ids.map((a, j) => [a, order[j]]))
  }
  // An augmenting-path matching handles restrictive exclusions without hanging.
  const recipients = new Map(),
    options = new Map(ids.map((a) => [a, shuffled(ids.filter((b) => ok(a, b)))]))
  function assign(a, seen) {
    for (const b of options.get(a)) {
      if (seen.has(b)) continue
      seen.add(b)
      if (!recipients.has(b) || assign(recipients.get(b), seen)) {
        recipients.set(b, a)
        return true
      }
    }
    return false
  }
  if (!shuffled(ids).every((a) => assign(a, new Set()))) return null
  return Object.fromEntries([...recipients].map(([b, a]) => [a, b]))
}
export function apply(s, c) {
  const me = s.members.find((m) => m.hash === c.hash),
    host = me === s.members[0]
  if (c.kind === 'join') {
    if (me) return
    if (s.matches) return 'locked'
    if (s.members.length >= 32) return 'full'
    const p = member(c)
    if (!p.name) return 'invalid'
    if (s.members.some((m) => m.name.toLowerCase() === p.name.toLowerCase())) return 'duplicate'
    s.members.push(p)
  } else if (!me) return 'missing'
  else if (c.kind === 'wish') {
    me.wish = wish(c.wish)
  } else if (c.kind === 'note') {
    if (!s.matches || !['toSanta', 'toPerson'].includes(c.channel)) return 'locked'
    const who = c.channel === 'toPerson' ? s.matches[me.id] : me.id
    const body = clean(c.message, 240)
    if (!body) return 'blank'
    s.notes ??= {}
    const thread = (s.notes[who] ??= [])
    if (thread.length >= 24) return 'limit'
    thread.push({ body, santa: c.channel === 'toPerson' })
  } else if (c.kind === 'remove') {
    if (!host || s.matches || c.id === me.id) return 'locked'
    s.members = s.members.filter((m) => m.id !== c.id)
  } else if (c.kind === 'draw') {
    if (!host || s.matches) return 'locked'
    if (s.members.length < 3) return 'small'
    const ids = s.members.map((m) => m.id)
    if (c.roster !== ids.join(',')) return 'changed'
    if (
      !Array.isArray(c.pairs) ||
      c.pairs.length > 100 ||
      !c.pairs.every(
        (p) => Array.isArray(p) && p.length === 2 && p[0] !== p[1] && p.every((x) => ids.includes(x)),
      )
    )
      return 'invalid'
    const pairs = match(ids, c.pairs)
    if (!pairs) return 'impossible'
    s.matches = pairs
  } else if (c.kind === 'close') {
    if (!host) return 'locked'
    s.closed = true
  } else return 'invalid'
  s.revision++
}
export function project(s, hash, reveal = false, channel = null) {
  if (s.closed) return { error: 'closed' }
  const me = s.members.find((m) => m.hash === hash)
  const base = {
    code: s.code,
    title: s.title,
    budget: s.budget,
    date: s.date,
    drawn: !!s.matches,
    count: s.members.length,
  }
  if (!me) return base
  const incoming = s.notes?.[me.id] || [],
    outgoing = s.notes?.[s.matches?.[me.id]] || []
  const target = reveal && s.matches && s.members.find((m) => m.id === s.matches[me.id])
  return {
    ...base,
    me: me.id,
    host: me === s.members[0],
    members: s.members.map(({ id, name }) => ({ id, name })),
    wish: me.wish,
    revision: s.revision,
    notesIn: incoming.length,
    notesOut: outgoing.length,
    ...(channel === 'toSanta' ? { thread: incoming } : channel === 'toPerson' ? { thread: outgoing } : {}),
    ...(target ? { match: { name: target.name, wish: target.wish } } : {}),
  }
}
