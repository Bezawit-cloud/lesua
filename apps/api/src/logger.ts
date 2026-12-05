import type { MiddlewareHandler } from 'hono'

// Method, path, status and duration only. Never body, query, headers, IP, user
// agent, text, audio, transcripts or keys.
export const requestLogger: MiddlewareHandler = async (c, next) => {
  const started = performance.now()
  await next()
  const durationMs = Math.round(performance.now() - started)
  console.log(`${c.req.method} ${c.req.path} ${c.res.status} ${durationMs}ms`)
}
