import type { MiddlewareHandler } from 'hono'

export interface RateLimitOptions {
  limit: number
  windowMs: number
  now?: () => Date
}

interface WindowState {
  count: number
  resetAt: number
}

const DEFAULT_LIMIT = 120
const DEFAULT_WINDOW_MS = 60_000

/**
 * Rate limiting with no client identifier at all. Each endpoint family has one
 * shared in-memory window, so no IP address, session or code is stored for it.
 * This is enough for a demo flood; a real pilot should rate limit at the edge.
 */
export function createPrivacyRateLimit(options: Partial<RateLimitOptions> = {}): MiddlewareHandler {
  const limit = options.limit ?? DEFAULT_LIMIT
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS
  const now = options.now ?? (() => new Date())
  const buckets = new Map<string, WindowState>()

  return async (c, next) => {
    const bucket = bucketFor(c.req.path, c.req.method)
    if (!bucket) return next()

    const current = now().getTime()
    let state = buckets.get(bucket)
    if (!state || state.resetAt <= current) {
      state = { count: 0, resetAt: current + windowMs }
      buckets.set(bucket, state)
    }
    state.count += 1

    if (state.count > limit) {
      const retryAfter = Math.max(1, Math.ceil((state.resetAt - current) / 1000))
      c.header('Retry-After', String(retryAfter))
      return c.json(
        {
          error: 'rate_limited',
          message: 'Too many requests. Please try again shortly.',
        },
        429,
      )
    }

    return next()
  }
}

function bucketFor(path: string, method: string): string | null {
  if (path === '/reports' || path.startsWith('/reports/')) return 'reports'
  if (path === '/ussd-ready' || path.startsWith('/ussd-ready/')) return 'ussd'
  if (path === '/ussd' || path.startsWith('/ussd/')) return 'ussd'
  if (path === '/flags') return 'flags'
  if (method === 'POST' && path === '/opportunities/flag') return 'opportunity-flags'
  if (method === 'POST' && path === '/opportunity-submissions') return 'opportunity-submissions'
  if (method === 'POST' && path === '/posts') return 'community-write'
  if (method === 'POST' && /^\/posts\/[^/]+\/comments$/.test(path)) return 'community-write'
  if (method === 'DELETE' && path.startsWith('/posts/')) return 'community-write'
  if (method === 'PATCH' && /^\/posts\/[^/]+$/.test(path)) return 'community-write'
  if (method === 'PUT' && /^\/posts\/[^/]+\/reaction$/.test(path)) return 'community-write'
  if (method === 'DELETE' && path.startsWith('/comments/')) return 'community-write'
  if (path === '/stt') return 'stt'
  if (path === '/tts') return 'tts'
  if (path === '/assistant/message') return 'assistant'
  if (path === '/auth/telegram') return 'telegram-auth'
  if (path === '/telegram/webhook') return 'telegram-webhook'
  return null
}
