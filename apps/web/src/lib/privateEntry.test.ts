import { beforeEach, describe, expect, it } from 'vitest'
import {
  PIN_ITERATIONS,
  isValidPin,
  readPrivateEntry,
  setPrivateEntryStatus,
  setUpGestureOnly,
  setUpWithPin,
  verifyPin,
} from './privateEntry'
import { KEYS } from './storage'

describe('private entry PIN', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('stores a salted PBKDF2 hash, never the PIN itself', async () => {
    const record = await setUpWithPin('1234', window.localStorage)

    expect(record.status).toBe('set_up')
    expect(record.method).toBe('pin')
    expect(record.salt).toBeTruthy()
    expect(record.hash).toBeTruthy()
    expect(record.hash).not.toContain('1234')
    expect(record.iterations).toBe(PIN_ITERATIONS)

    const raw = window.localStorage.getItem(KEYS.privateEntry) ?? ''
    expect(raw).not.toContain('1234')
  })

  it('accepts the right PIN and silently rejects a wrong one', async () => {
    await setUpWithPin('1234', window.localStorage)

    await expect(verifyPin('1234', window.localStorage)).resolves.toBe(true)
    await expect(verifyPin('9999', window.localStorage)).resolves.toBe(false)
    await expect(verifyPin('12', window.localStorage)).resolves.toBe(false)
  })

  it('supports gesture-only and status changes', async () => {
    setUpGestureOnly(window.localStorage)
    expect(readPrivateEntry(window.localStorage).method).toBe('gesture')
    await expect(verifyPin('1234', window.localStorage)).resolves.toBe(false)

    setPrivateEntryStatus('declined', window.localStorage)
    expect(readPrivateEntry(window.localStorage).status).toBe('declined')
  })

  it('validates PIN length and digits', () => {
    expect(isValidPin('1234')).toBe(true)
    expect(isValidPin('123456')).toBe(true)
    expect(isValidPin('123')).toBe(false)
    expect(isValidPin('1234567')).toBe(false)
    expect(isValidPin('12a4')).toBe(false)
  })
})
