import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto'
import bcrypt from 'bcryptjs'

const ALGORITHM = 'aes-256-gcm'
const IV_BYTES = 12
const TAG_BYTES = 16
const VERSION = 'v1'

// No 0/O/1/I: a case code should survive being read aloud or written down.
const CASE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const CASE_LENGTH = 12

// A real bcrypt hash of a value nobody uses. Comparing against it when a case
// code does not exist keeps the "wrong code" and "wrong PIN" paths similar.
export const DUMMY_PIN_HASH = '$2b$10$MsO3vWUshubLjEL2qXv9GuDJRqyAq9arcsMv0OmQl1YFyLgrY5BOa'

/** AES-256-GCM. A fresh random nonce is generated for every call. */
export function encryptJson(key: Buffer, value: unknown, aad?: string): string {
  if (key.length !== 32) throw new Error('encryption key must be 32 bytes')
  const iv = randomBytes(IV_BYTES)
  const cipher = createCipheriv(ALGORITHM, key, iv)
  if (aad) cipher.setAAD(Buffer.from(aad, 'utf8'))
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [VERSION, iv.toString('base64url'), tag.toString('base64url'), ciphertext.toString('base64url')].join(
    '.',
  )
}

export function decryptJson<T>(key: Buffer, blob: string, aad?: string): T {
  if (key.length !== 32) throw new Error('encryption key must be 32 bytes')
  const parts = blob.split('.')
  if (parts.length !== 4 || parts[0] !== VERSION) throw new Error('unsupported payload format')
  const iv = Buffer.from(parts[1], 'base64url')
  const tag = Buffer.from(parts[2], 'base64url')
  const ciphertext = Buffer.from(parts[3], 'base64url')
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) throw new Error('invalid payload nonce')
  const decipher = createDecipheriv(ALGORITHM, key, iv)
  if (aad) decipher.setAAD(Buffer.from(aad, 'utf8'))
  decipher.setAuthTag(tag)
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8')
  return JSON.parse(plaintext) as T
}

export function generateCaseCode(): string {
  const bytes = randomBytes(CASE_LENGTH)
  let raw = ''
  for (let i = 0; i < CASE_LENGTH; i += 1) {
    // 256 is a multiple of 32, so the modulo is unbiased.
    raw += CASE_ALPHABET[bytes[i] % CASE_ALPHABET.length]
  }
  return formatCaseCode(raw)
}

function formatCaseCode(raw: string): string {
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`
}

/** Returns the canonical grouped form, or null if the value cannot be a case code. */
export function normalizeCaseCode(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const raw = value.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (raw.length !== CASE_LENGTH) return null
  for (const char of raw) {
    if (!CASE_ALPHABET.includes(char)) return null
  }
  return formatCaseCode(raw)
}

/** A lenient in-memory key for the lockout counter. Never written anywhere. */
export function lockoutKey(value: unknown): string {
  const canonical = normalizeCaseCode(value)
  if (canonical) return canonical
  return String(value ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 64)
    .padEnd(1, '_')
}

export function normalizePin(value: unknown): string | null {
  const pin = typeof value === 'number' ? String(value) : value
  if (typeof pin !== 'string' || !/^[0-9]{4,6}$/.test(pin)) return null
  return pin
}

export async function hashPin(pin: string, rounds = 10): Promise<string> {
  return bcrypt.hash(pin, rounds)
}

export async function verifyPin(pin: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(pin, hash)
  } catch {
    return false
  }
}

export function newId(): string {
  return randomUUID()
}

/** A stable, opaque admin id for audit_log (which stores a uuid, not an email). */
export function adminIdForEmail(email: string): string {
  const bytes = createHash('sha256').update(`leswa-admin:${email.trim().toLowerCase()}`).digest()
  const hex = Buffer.from(bytes.subarray(0, 16))
  hex[6] = (hex[6] & 0x0f) | 0x50
  hex[8] = (hex[8] & 0x3f) | 0x80
  const id = hex.toString('hex')
  return `${id.slice(0, 8)}-${id.slice(8, 12)}-${id.slice(12, 16)}-${id.slice(16, 20)}-${id.slice(20)}`
}

/** Derive a separate session-signing key from the report key when none is set. */
export function deriveAdminSessionSecret(reportKey: Buffer): Buffer {
  return createHmac('sha256', reportKey).update('leswa-admin-session-v1').digest()
}

export function constantTimeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, 'utf8')
  const right = Buffer.from(b, 'utf8')
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}
