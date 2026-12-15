import { createHook, sleep } from 'workflow'
import { commit } from '../lib/commit'
export async function room(initial) {
  'use workflow'
  const incoming = createHook({ token: 'snow-' + initial.code })
  let state = await commit(initial, null)
  const expire = sleep(new Date(Date.parse(initial.date) + 31 * 86400000)).then(() => null)
  while (!state.closed) {
    const next = await Promise.race([incoming, expire])
    if (!next) break
    state = await commit(state, next)
  }
  incoming.dispose()
  return 'closed'
}
