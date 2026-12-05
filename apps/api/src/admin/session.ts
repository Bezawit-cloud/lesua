import type { Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { createHmac } from 'node:crypto'
import { adminIdForEmail, constantTimeEqual, deriveAdminSessionSecret } from '../report/crypto.js'

export const ADMIN_COOKIE = 'leswa_admin_session'
const SESSION_SECONDS = 8 * 60 * 60

export interface AdminSession {
  sub: string
  admin_id: string
  scope: 'admin'
  iat: number
  exp: number
}

export function resolveSessionSecret(explicit?: string | Buffer, reportKey?: Buffer): Buffer {
  if (Buffer.isBuffer(explicit)) return explicit
  if (typeof explicit === 'string' && explicit.length > 0) return Buffer.from(explicit, 'utf8')
  if (!reportKey) throw new Error('a report key is required to derive the admin session secret')
  return deriveAdminSessionSecret(reportKey)
}

export function createAdminSession(
  email: string,
  secret: Buffer,
  now: () => Date = () => new Date(),
): { token: string; session: AdminSession } {
  const issued = Math.floor(now().getTime() / 1000)
  const session: AdminSession = {
    sub: email.trim().toLowerCase(),
    admin_id: adminIdForEmail(email),
    scope: 'admin',
    iat: issued,
    exp: issued + SESSION_SECONDS,
  }
  const body = Buffer.from(JSON.stringify(session), 'utf8').toString('base64url')
  const signature = createHmac('sha256', secret).update(body).digest('base64url')
  return { token: `${body}.${signature}`, session }
}

export function verifyAdminSession(
  token: string | undefined,
  secret: Buffer,
  now: () => Date = () => new Date(),
): AdminSession | null {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [body, signature] = parts
  const expected = createHmac('sha256', secret).update(body).digest('base64url')
  if (!constantTimeEqual(signature, expected)) return null

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Partial<AdminSession>
    if (
      parsed.scope !== 'admin' ||
      typeof parsed.sub !== 'string' ||
      typeof parsed.admin_id !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null
    }
    if (parsed.exp * 1000 <= now().getTime()) return null
    return parsed as AdminSession
  } catch {
    return null
  }
}

export function readAdminSession(c: Context, secret: Buffer, now?: () => Date): AdminSession | null {
  return verifyAdminSession(getCookie(c, ADMIN_COOKIE), secret, now)
}

export function setAdminCookie(c: Context, token: string, secure: boolean): void {
  setCookie(c, ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'Strict',
    secure,
    path: '/admin',
    maxAge: SESSION_SECONDS,
  })
}

export function clearAdminCookie(c: Context): void {
  deleteCookie(c, ADMIN_COOKIE, { path: '/admin' })
}
