'use step'
import { getWritable } from 'workflow'
import { newState, update } from './access.js'
export async function record(initial, c) {
  const s = initial
  if (!c && s.type === 'profile') Object.assign(s, newState())
  if (c && !Object.hasOwn(s.receipts, c.request)) {
    s.receipts[c.request] = update(s, c)
    const ids = Object.keys(s.receipts)
    if (ids.length > 24) delete s.receipts[ids[0]]
  }
  const w = getWritable().getWriter()
  try {
    await w.write(s)
  } finally {
    w.releaseLock()
  }
  return s
}
