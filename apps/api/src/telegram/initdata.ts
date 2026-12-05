import { createHmac, timingSafeEqual } from 'node:crypto'

export const MAX_INIT_DATA_AGE_SECONDS = 60 * 60

export interface TelegramUser {
  id: number
  first_name?: string
  last_name?: string
  username?: string
  language_code?: string
  is_premium?: boolean
}

export interface VerifiedInitData {
  user: TelegramUser
  auth_date: number
}

function equalHex(left: string, right: string): boolean {
  if (left.length !== right.length) return false
  try {
    return timingSafeEqual(Buffer.from(left, 'hex'), Buffer.from(right, 'hex'))
  } catch {
    return false
  }
}

function parseUser(raw: string | null): TelegramUser | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const record = parsed as Record<string, unknown>
    if (typeof record.id !== 'number' || !Number.isFinite(record.id)) return null
    const user: TelegramUser = { id: record.id }
    for (const key of ['first_name', 'last_name', 'username', 'language_code'] as const) {
      if (typeof record[key] === 'string') user[key] = record[key] as string
    }
    if (typeof record.is_premium === 'boolean') user.is_premium = record.is_premium
    return user
  } catch {
    return null
  }
}

/**
 * Verify Telegram Mini App initData.
 *
 * The bot token is never logged or returned. The hash is HMAC-SHA256 over the
 * sorted data-check string, keyed with HMAC-SHA256("WebAppData", bot_token).
 * Entries older than MAX_INIT_DATA_AGE_SECONDS are rejected.
 */
export function verifyTelegramInitData(
  raw: string | undefined | null,
  botToken: string,
  options: { now?: number; maxAgeSeconds?: number } = {},
): VerifiedInitData | null {
  if (!raw || !botToken) return null

  let params: URLSearchParams
  try {
    params = new URLSearchParams(raw)
  } catch {
    return null
  }

  const hash = params.get('hash')
  if (!hash || !/^[0-9a-f]{64}$/i.test(hash)) return null

  const entries: Array<[string, string]> = []
  params.forEach((value, key) => {
    if (key !== 'hash') entries.push([key, value])
  })
  entries.sort(([left], [right]) => left.localeCompare(right))
  const dataCheckString = entries.map(([key, value]) => `${key}=${value}`).join('\n')

  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest()
  const computed = createHmac('sha256', secret).update(dataCheckString).digest('hex')
  if (!equalHex(computed, hash.toLowerCase())) return null

  const authDate = Number.parseInt(params.get('auth_date') ?? '', 10)
  if (!Number.isFinite(authDate) || authDate <= 0) return null

  const nowSeconds = Math.floor((options.now ?? Date.now()) / 1000)
  const maxAge = options.maxAgeSeconds ?? MAX_INIT_DATA_AGE_SECONDS
  const age = nowSeconds - authDate
  // Reject stale entries, and tolerate only a little future clock skew.
  if (age > maxAge || age < -60) return null

  const user = parseUser(params.get('user'))
  if (!user) return null

  return { user, auth_date: authDate }
}
