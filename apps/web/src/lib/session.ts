import { KEYS, readJson, writeJson } from './storage'

export interface SessionState {
  /** Free text being written; never sent anywhere by this milestone. */
  draft: string
  /** Case code currently on screen, if any. */
  caseCode: string
}

const empty: SessionState = { draft: '', caseCode: '' }
let memory: SessionState = { ...empty }

/** Read sessionStorage once at startup. Reading is not a privacy action. */
export function loadSession(storage: Storage = window.sessionStorage): SessionState {
  const stored = readJson<Partial<SessionState>>(storage, KEYS.session)
  memory = {
    draft: typeof stored?.draft === 'string' ? stored.draft : '',
    caseCode: typeof stored?.caseCode === 'string' ? stored.caseCode : '',
  }
  return { ...memory }
}

export function getSession(): SessionState {
  return { ...memory }
}

export function setDraft(draft: string, storage: Storage = window.sessionStorage): void {
  memory = { ...memory, draft }
  writeJson(storage, KEYS.session, memory)
}

export function setCaseCode(caseCode: string, storage: Storage = window.sessionStorage): void {
  memory = { ...memory, caseCode }
  writeJson(storage, KEYS.session, memory)
}

export function clearSessionMemory(): void {
  memory = { ...empty }
}

/**
 * Quick exit: drop the draft, the on-screen case code and all sessionStorage.
 * localStorage (private_entry and language) is deliberately untouched.
 */
export function clearDraftAndSessionStorage(storage: Storage = window.sessionStorage): void {
  clearSessionMemory()
  try {
    storage.clear()
  } catch {
    // Ignore unavailable storage.
  }
}

/**
 * Clear my session / Reset app: the strong action. Wipes everything on the
 * device, including private_entry and the language choice.
 */
export function clearEverything(
  local: Storage = window.localStorage,
  session: Storage = window.sessionStorage,
): void {
  clearSessionMemory()
  try {
    session.clear()
  } catch {
    // Ignore unavailable storage.
  }
  try {
    local.clear()
  } catch {
    // Ignore unavailable storage.
  }
}
