import type { Context } from 'hono'

const MAX_BODY_BYTES = 64 * 1024

export type JsonBodyResult =
  | { ok: true; body: unknown }
  | { ok: false; response: Response }

export async function readJsonBody(c: Context): Promise<JsonBodyResult> {
  const length = Number.parseInt(c.req.header('content-length') ?? '', 10)
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) {
    return {
      ok: false,
      response: c.json({ error: 'body_too_large', message: 'The request body is too large.' }, 413),
    }
  }
  try {
    return { ok: true, body: await c.req.json() }
  } catch {
    return {
      ok: false,
      response: c.json({ error: 'invalid_json', message: 'Send a valid JSON body.' }, 400),
    }
  }
}
