const KEYS = {
  language: 'leswa.language',
  onboarded: 'leswa.onboarded',
  telegramNoteSeen: 'leswa.telegram_note_seen',
  unlockHintSeen: 'leswa.unlock_hint_seen',
  privateEntry: 'leswa.private_entry',
  session: 'leswa.session',
  crisisProviders: 'leswa.crisis_providers',
  communityHiddenPosts: 'leswa.community.hidden_posts',
  communityHiddenComments: 'leswa.community.hidden_comments',
  communityBlockedUsers: 'leswa.community.blocked_users',
  communityReported: 'leswa.community.reported',
  communityDevice: 'leswa.community.device',
  opportunitySaved: 'leswa.opportunities.saved',
  opportunitySubmissions: 'leswa.opportunities.submissions',
} as const

export { KEYS }

export function readString(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

export function writeString(storage: Storage, key: string, value: string): void {
  try {
    storage.setItem(key, value)
  } catch {
    // Storage can be unavailable (private mode, quota). The app still works.
  }
}

export function readJson<T>(storage: Storage, key: string): T | null {
  const raw = readString(storage, key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function writeJson(storage: Storage, key: string, value: unknown): void {
  writeString(storage, key, JSON.stringify(value))
}

export function removeKey(storage: Storage, key: string): void {
  try {
    storage.removeItem(key)
  } catch {
    // Ignore unavailable storage.
  }
}
