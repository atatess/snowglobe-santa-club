// An abbreviated fingerprint binds the code on screen to the receiving browser's public key.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const bytes = (s) => new TextEncoder().encode(s)
const encode = (b) => btoa(String.fromCharCode(...new Uint8Array(b)))
const decode = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0))
export async function fingerprint(pub) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes(pub)))
  return Array.from(hash.slice(0, 10), (v) => alphabet[v & 31]).join('')
}
export async function endpoint() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey'])
  const pub = encode(await crypto.subtle.exportKey('raw', pair.publicKey))
  return { pub, privateKey: pair.privateKey, code: await fingerprint(pub) }
}
async function shared(local, pub) {
  const publicKey = await crypto.subtle.importKey(
    'raw',
    decode(pub),
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  )
  return crypto.subtle.deriveKey(
    { name: 'ECDH', public: publicKey },
    local.privateKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}
export async function pack(pub, code, data) {
  if ((await fingerprint(pub)) !== code) throw Error('expired')
  const local = await endpoint(),
    key = await shared(local, pub),
    iv = crypto.getRandomValues(new Uint8Array(12))
  const body = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: bytes(code) },
    key,
    bytes(JSON.stringify(data)),
  )
  return { pub: local.pub, iv: encode(iv), body: encode(body) }
}
export async function unpack(local, packet) {
  const key = await shared(local, packet.pub)
  const b = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: decode(packet.iv), additionalData: bytes(local.code) },
    key,
    decode(packet.body),
  )
  const { code, key: secret } = JSON.parse(new TextDecoder().decode(b))
  if (
    typeof code !== 'string' ||
    typeof secret !== 'string' ||
    !/^[A-Z2-9]{9}$/.test(code) ||
    !/^[0-9a-f]{48}$/.test(secret)
  )
    throw Error('invalid')
  return { code, key: secret }
}
