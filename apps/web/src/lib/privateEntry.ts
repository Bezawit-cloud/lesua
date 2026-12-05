import { KEYS, readJson, writeJson } from './storage'

export type PrivateEntryStatus = 'not_asked' | 'set_up' | 'later' | 'declined'
export type PrivateEntryMethod = 'pin' | 'gesture'

export interface PrivateEntryRecord {
  status: PrivateEntryStatus
  method: PrivateEntryMethod
  salt: string | null
  hash: string | null
  iterations: number
}

export const PIN_MIN_LENGTH = 4
export const PIN_MAX_LENGTH = 6
export const PIN_ITERATIONS = 210_000

const defaultRecord: PrivateEntryRecord = {
  status: 'not_asked',
  method: 'gesture',
  salt: null,
  hash: null,
  iterations: PIN_ITERATIONS,
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function base64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export function isValidPin(pin: string): boolean {
  return new RegExp(`^\\d{${PIN_MIN_LENGTH},${PIN_MAX_LENGTH}}$`).test(pin)
}

export function readPrivateEntry(storage: Storage = window.localStorage): PrivateEntryRecord {
  const stored = readJson<Partial<PrivateEntryRecord>>(storage, KEYS.privateEntry)
  if (!stored) return { ...defaultRecord }

  const status: PrivateEntryStatus =
    stored.status === 'set_up' ||
    stored.status === 'later' ||
    stored.status === 'declined' ||
    stored.status === 'not_asked'
      ? stored.status
      : 'not_asked'
  const method: PrivateEntryMethod = stored.method === 'pin' ? 'pin' : 'gesture'

  return {
    status,
    method,
    salt: typeof stored.salt === 'string' ? stored.salt : null,
    hash: typeof stored.hash === 'string' ? stored.hash : null,
    iterations:
      typeof stored.iterations === 'number' && stored.iterations > 0
        ? stored.iterations
        : PIN_ITERATIONS,
  }
}

export function savePrivateEntry(
  record: PrivateEntryRecord,
  storage: Storage = window.localStorage,
): void {
  writeJson(storage, KEYS.privateEntry, record)
}

/** PBKDF2-SHA-256 through WebCrypto. No custom crypto is written here. */
export async function derivePinHash(
  pin: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations = PIN_ITERATIONS,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    key,
    256,
  )
  return bytesToBase64(new Uint8Array(bits))
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export async function setUpWithPin(
  pin: string,
  storage: Storage = window.localStorage,
): Promise<PrivateEntryRecord> {
  if (!isValidPin(pin)) throw new Error('PIN must be 4 to 6 digits')
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derivePinHash(pin, salt)
  const record: PrivateEntryRecord = {
    status: 'set_up',
    method: 'pin',
    salt: bytesToBase64(salt),
    hash,
    iterations: PIN_ITERATIONS,
  }
  savePrivateEntry(record, storage)
  return record
}

export function setUpGestureOnly(
  storage: Storage = window.localStorage,
): PrivateEntryRecord {
  const record: PrivateEntryRecord = {
    status: 'set_up',
    method: 'gesture',
    salt: null,
    hash: null,
    iterations: PIN_ITERATIONS,
  }
  savePrivateEntry(record, storage)
  return record
}

export function setPrivateEntryStatus(
  status: 'later' | 'declined' | 'not_asked',
  storage: Storage = window.localStorage,
): PrivateEntryRecord {
  const record: PrivateEntryRecord = { ...defaultRecord, status }
  savePrivateEntry(record, storage)
  return record
}

export async function verifyPin(
  pin: string,
  storage: Storage = window.localStorage,
): Promise<boolean> {
  const record = readPrivateEntry(storage)
  if (record.status !== 'set_up' || record.method !== 'pin') return false
  if (!record.salt || !record.hash) return false
  if (!isValidPin(pin)) return false

  try {
    const hash = await derivePinHash(pin, base64ToBytes(record.salt), record.iterations)
    return constantTimeEqual(hash, record.hash)
  } catch {
    return false
  }
}
