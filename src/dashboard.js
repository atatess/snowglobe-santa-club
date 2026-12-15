// Compare calendar dates, independent of the device's daylight-saving transitions.
export function giftDays(date, today) {
  return (Date.parse(date) - Date.parse(today)) / 86400000
}

export function groupAction({ drawn, host, count }) {
  if (drawn) return 'reveal'
  return host && count >= 3 ? 'rules' : 'invite'
}

// Store a fingerprint only. A signed-in user's member key stays out of local storage.
export async function marker(key) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('')
}

export async function lastGroup(groups, recent) {
  const codes = Object.keys(groups)
  if (codes.length === 1) return codes[0]
  if (!recent) return null
  const tags = await Promise.all(codes.map((c) => marker(groups[c].key)))
  return codes[tags.indexOf(recent)] ?? null
}
