'use step'
import { getWritable } from 'workflow'
import { apply } from './game'
export async function commit(previous, cmd) {
  const s = previous
  if (cmd && !Object.hasOwn(s.receipts, cmd.request)) {
    s.receipts[cmd.request] = apply(s, cmd) || true
    const keys = Object.keys(s.receipts)
    if (keys.length > 32) delete s.receipts[keys[0]]
  }
  const writer = getWritable().getWriter()
  try {
    await writer.write(s)
  } finally {
    writer.releaseLock()
  }
  return s
}
