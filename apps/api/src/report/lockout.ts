export const MAX_PIN_FAILURES = 5
export const PIN_LOCK_MS = 15 * 60 * 1000

interface LockEntry {
  failures: number
  lockedUntil: number
  updatedAt: number
}

export interface LockState {
  locked: boolean
  retryAfterSeconds: number
}

/**
 * In-memory PIN lockout. It is keyed only by the attempted case code; no IP,
 * user agent, session or other identifier is kept. Restarting the process
 * clears it, which is an honest limit of the demo.
 */
export class PinLockout {
  private readonly entries = new Map<string, LockEntry>()

  constructor(private readonly now: () => Date = () => new Date()) {}

  check(key: string): LockState {
    const now = this.now().getTime()
    const entry = this.entries.get(key)
    if (!entry) return { locked: false, retryAfterSeconds: 0 }
    if (entry.lockedUntil > now) {
      return {
        locked: true,
        retryAfterSeconds: Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000)),
      }
    }
    if (entry.lockedUntil > 0) this.entries.delete(key)
    else if (now - entry.updatedAt > PIN_LOCK_MS) this.entries.delete(key)
    return { locked: false, retryAfterSeconds: 0 }
  }

  /** Records one bad PIN/code attempt. The fifth attempt starts the lock. */
  fail(key: string): LockState {
    const now = this.now().getTime()
    this.prune(now)

    const existing = this.entries.get(key)
    if (existing && existing.lockedUntil > now) {
      return {
        locked: true,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.lockedUntil - now) / 1000)),
      }
    }

    const entry: LockEntry = existing ?? { failures: 0, lockedUntil: 0, updatedAt: now }
    // An expired lock, or a long gap, starts a fresh failure window.
    if (
      (entry.lockedUntil > 0 && entry.lockedUntil <= now) ||
      (entry.lockedUntil === 0 && now - entry.updatedAt > PIN_LOCK_MS)
    ) {
      entry.failures = 0
      entry.lockedUntil = 0
    }
    entry.failures += 1
    entry.updatedAt = now
    if (entry.failures >= MAX_PIN_FAILURES) {
      entry.failures = 0
      entry.lockedUntil = now + PIN_LOCK_MS
    }
    this.entries.set(key, entry)

    if (entry.lockedUntil > now) {
      return {
        locked: true,
        retryAfterSeconds: Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000)),
      }
    }
    return { locked: false, retryAfterSeconds: 0 }
  }

  /** A correct PIN clears the counter for that case code. */
  succeed(key: string): void {
    this.entries.delete(key)
  }

  private prune(now: number): void {
    for (const [key, entry] of this.entries) {
      if (entry.lockedUntil > 0) {
        if (entry.lockedUntil <= now) this.entries.delete(key)
      } else if (now - entry.updatedAt > PIN_LOCK_MS) {
        this.entries.delete(key)
      }
    }
  }
}
