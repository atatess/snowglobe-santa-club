import { getHookByToken, getRun, resumeHook, start } from 'workflow/api'
import { room } from '../../../workflows/room'
import { create, digest, project } from '../../../lib/game'
import { randomUUID } from 'node:crypto'
export const maxDuration = 30
const windows = new Map()
function tooOften(req, kind, user) {
  const slot = Math.floor(Date.now() / 600000)
  const key = digest(
    (req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || 'unknown') +
      '-' +
      kind +
      (['view', 'reveal', 'chat', 'note', 'wish'].includes(kind) ? user : ''),
  )
  if (windows.size > 4096) windows.clear()
  let v = windows.get(key)
  if (v?.slot !== slot) {
    v = { slot, count: 0 }
    windows.set(key, v)
  }
  return ++v.count > (kind === 'create' ? 12 : kind === 'view' ? 400 : 130)
}
const json = (v) => Response.json(v, { headers: { 'Cache-Control': 'no-store' } })
const fail = (error) => json({ error })
async function read(run, id) {
  const reader = run.getReadable({ startIndex: -1 }).getReader()
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('stream timeout')), 18000)
  })
  try {
    while (true) {
      const { value, done } = await Promise.race([reader.read(), timeout])
      if (done) throw Error('closed')
      if (value?.members && (!id || Object.hasOwn(value.receipts, id))) return value
    }
  } finally {
    clearTimeout(timer)
    reader.cancel().catch(() => {})
  }
}
export async function POST(req) {
  try {
    if (
      !req.headers.get('content-type')?.startsWith('application/json') ||
      Number(req.headers.get('content-length')) > 8192 ||
      req.headers.get('sec-fetch-site') === 'cross-site'
    )
      return fail('invalid')
    const data = await req.json()
    if (!data || JSON.stringify(data).length > 8000) return fail('invalid')
    const { kind, key, code, title, name, date, budget, wish, id, pairs, roster, channel, message } = data
    if (
      !['view', 'create', 'chat', 'reveal', 'join', 'wish', 'draw', 'remove', 'close', 'note'].includes(kind)
    )
      return fail('invalid')
    if (typeof key !== 'string' || !/^[a-f0-9]{48}$/.test(key)) return fail('invalid')
    if (tooOften(req, kind, key)) return fail('slow')
    const hash = digest(key),
      cmd = {
        kind,
        hash,
        title,
        name,
        date,
        budget,
        wish,
        id,
        pairs,
        roster,
        channel,
        message,
        request: randomUUID(),
      }
    if (kind === 'create') {
      const s = create(cmd)
      if (!s) return fail('invalid')
      const run = await start(room, [s])
      return json(project(await read(run), hash))
    }
    if (typeof code !== 'string' || !/^[A-Z2-9]{9}$/.test(code)) return fail('badCode')
    const token = 'snow-' + code
    let hook
    try {
      hook = await getHookByToken(token)
    } catch (e) {
      if (e.name?.includes('NotFound') || e.status === 404 || String(e.message).includes('not found'))
        return fail('badCode')
      throw e
    }
    if (!hook) return fail('badCode')
    const run = getRun(hook.runId)
    let s = await read(run)
    if (s.code !== code || s.closed) return fail('closed')
    if (kind === 'chat') return json(project(s, hash, false, channel))
    if (kind === 'view' || kind === 'reveal') return json(project(s, hash, kind === 'reveal'))
    const i = s.members.findIndex((m) => m.hash === hash)
    if (kind === 'note' && !s.matches) return fail('locked')
    if (kind !== 'join' && i < 0) return fail('missing')
    if (['draw', 'remove', 'close'].includes(kind) && i !== 0) return fail('locked')
    if (kind === 'join' && i >= 0) return json(project(s, hash))
    if (s.matches && ['join', 'draw', 'remove'].includes(kind)) return fail('locked')
    await resumeHook(token, cmd)
    s = await read(run, cmd.request)
    if (s.receipts[cmd.request] !== true) return fail(s.receipts[cmd.request])
    return json(s.closed ? { closed: true } : project(s, hash, false, kind === 'note' ? channel : null))
  } catch (e) {
    console.error('Exchange failed', e.name, e.message?.slice(0, 200))
    return fail('network')
  }
}
