import type { Need } from '../report/validation.js'
import type { UssdContact, UssdLanguage } from './text.js'

export const USSD_SESSION_TTL_MS = 2 * 60 * 1000

export type UssdState =
  | 'language'
  | 'need'
  | 'contact'
  | 'phone'
  | 'consent'
  | 'pin'
  | 'summary'
  | 'done'
  | 'cancelled'

export interface UssdSession {
  state: UssdState
  language: UssdLanguage | null
  need: Need | null
  contact: UssdContact | null
  /** In-memory only. Never written to the database, logs or errors. */
  phone: string | null
  pin: string | null
  lastSeen: number
}

export interface UssdTakeResult {
  session: UssdSession
  expired: boolean
}

function emptySession(now: number): UssdSession {
  return {
    state: 'language',
    language: null,
    need: null,
    contact: null,
    phone: null,
    pin: null,
    lastSeen: now,
  }
}

/**
 * In-memory USSD sessions. The phone number lives only in this map and is
 * discarded on timeout, cancel, success or process restart.
 */
export class UssdSessionStore {
  private readonly sessions = new Map<string, UssdSession>()

  constructor(
    private readonly now: () => Date = () => new Date(),
    private readonly ttlMs: number = USSD_SESSION_TTL_MS,
    private readonly maxSessions: number = 500,
  ) {}

  take(sessionId: string): UssdTakeResult {
    const current = this.now().getTime()
    const existing = this.sessions.get(sessionId)
    if (existing) {
      if (current - existing.lastSeen >= this.ttlMs) {
        this.sessions.delete(sessionId)
        return { session: emptySession(current), expired: true }
      }
      existing.lastSeen = current
      return { session: existing, expired: false }
    }

    this.prune(current)
    if (this.sessions.size >= this.maxSessions) {
      const oldest = this.sessions.keys().next().value as string | undefined
      if (oldest) this.sessions.delete(oldest)
    }
    const session = emptySession(current)
    this.sessions.set(sessionId, session)
    return { session, expired: false }
  }

  delete(sessionId: string): void {
    this.sessions.delete(sessionId)
  }

  reset(sessionId: string): void {
    this.sessions.set(sessionId, emptySession(this.now().getTime()))
  }

  private prune(current: number): void {
    for (const [id, session] of this.sessions) {
      if (current - session.lastSeen >= this.ttlMs) this.sessions.delete(id)
    }
  }
}
