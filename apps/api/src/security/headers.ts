import type { MiddlewareHandler } from 'hono'

// The Mini App is framed only by Telegram. No X-Frame-Options header is sent,
// because DENY/SAMEORIGIN would break the Telegram Web iframe.
const FRAME_ANCESTORS =
  "frame-ancestors 'self' https://web.telegram.org https://telegram.org https://*.telegram.org"

// Pages that can show a case code, a draft, an admin session or bot data.
const NO_STORE_PATH = /^\/(reports|ussd|ussd-sim|admin|auth|telegram)(\/|$)/

/**
 * Baseline headers for every response. Header-only; no body or request data is
 * read, stored or logged.
 */
export const securityHeaders: MiddlewareHandler = async (c, next) => {
  await next()

  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Referrer-Policy', 'no-referrer')
  c.header('Content-Security-Policy', FRAME_ANCESTORS)

  if (NO_STORE_PATH.test(c.req.path)) {
    c.header('Cache-Control', 'no-store')
  }
}
