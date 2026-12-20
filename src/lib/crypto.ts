/**
 * The sync code is generated, never chosen, so it has 140 bits of randomness and cannot be guessed.
 * Two separate secrets come out of it: an id the server sees, and a key it never sees.
 */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const LENGTH = 28

export function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(LENGTH))
  return formatCode(Array.from(bytes, (b) => ALPHABET[b & 31]).join(''))
}

export function formatCode(raw: string): string {
  return raw.replace(/(.{4})(?=.)/g, '$1-')
}

/** Accepts lower case, missing dashes and the usual look-alikes. Undefined if it is not a code. */
export function parseCode(input: string): string | undefined {
  const raw = input.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')
  return raw.length === LENGTH && [...raw].every((c) => ALPHABET.includes(c)) ? formatCode(raw) : undefined
}

export interface Vault {
  id: string
  key: CryptoKey
}

const enc = new TextEncoder()
const AAD = enc.encode('hierba.sync.v1')

export async function openVault(code: string): Promise<Vault> {
  const base = await crypto.subtle.importKey('raw', enc.encode(code.replace(/-/g, '')), 'HKDF', false, ['deriveBits', 'deriveKey'])
  const params = (info: string) => ({ name: 'HKDF', hash: 'SHA-256', salt: AAD, info: enc.encode(info) })
  const id = await crypto.subtle.deriveBits(params('id'), base, 256)
  const key = await crypto.subtle.deriveKey(params('key'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  return { id: Array.from(new Uint8Array(id), (b) => b.toString(16).padStart(2, '0')).join(''), key }
}

export async function seal(v: Vault, value: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: AAD }, v.key, enc.encode(JSON.stringify(value))))
  let s = ''
  for (const b of iv) s += String.fromCharCode(b)
  for (const b of body) s += String.fromCharCode(b)
  return btoa(s)
}

export async function unseal(v: Vault, data: string): Promise<unknown> {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: AAD }, v.key, bytes.slice(12))
  return JSON.parse(new TextDecoder().decode(plain))
}
