import { createHook, sleep } from 'workflow'
import { record } from '../lib/store-access'
export async function access(initial) {
  'use workflow'
  const incoming = createHook({ token: initial.token })
  let state = await record(initial, null)
  let until = initial.expires,
    deadline = sleep(new Date(until)).then(() => null)
  while (true) {
    const next = await Promise.race([incoming, deadline])
    if (!next) {
      if (state.expires <= until) break
      until = state.expires
      deadline = sleep(new Date(until)).then(() => null)
      continue
    }
    state = await record(state, next)
  }
  incoming.dispose()
  return 'expired'
}
