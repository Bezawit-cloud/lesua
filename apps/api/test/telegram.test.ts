import { createHmac } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { verifyTelegramInitData } from '../src/telegram/initdata.js'

afterEach(() => {
  vi.unstubAllGlobals()
})

const TOKEN = '123456789:test-token-not-a-real-secret'
const SECRET = 'webhook-secret-not-a-real-secret'
const MINI_APP = 'https://lesua.example.org'

function initData(options: { token?: string; authDate?: number; user?: object } = {}): string {
  const params = new URLSearchParams()
  params.set('auth_date', String(options.authDate ?? Math.floor(Date.now() / 1000)))
  params.set('query_id', 'AAH-test-query')
  params.set('user', JSON.stringify(options.user ?? { id: 42, first_name: 'Test', language_code: 'am' }))
  const entries: Array<[string, string]> = []
  params.forEach((value, key) => entries.push([key, value]))
  entries.sort(([left], [right]) => left.localeCompare(right))
  const check = entries.map(([key, value]) => `${key}=${value}`).join('\n')
  const secret = createHmac('sha256', 'WebAppData').update(options.token ?? TOKEN).digest()
  const hash = createHmac('sha256', secret).update(check).digest('hex')
  params.set('hash', hash)
  return params.toString()
}

function makeApp(overrides: Partial<Parameters<typeof createApp>[0]> = {}) {
  return createApp({
    webDist: '/nonexistent',
    reportKey: Buffer.alloc(32, 17),
    telegramBotToken: TOKEN,
    telegramWebhookSecret: SECRET,
    miniAppUrl: MINI_APP,
    ...overrides,
  })
}

describe('telegram initData', () => {
  it('accepts a correctly signed, recent payload', () => {
    const verified = verifyTelegramInitData(initData(), TOKEN)
    expect(verified?.user.id).toBe(42)
  })

  it('rejects a signature from a different bot token', () => {
    expect(verifyTelegramInitData(initData({ token: 'another-token' }), TOKEN)).toBeNull()
  })

  it('rejects initData older than one hour', () => {
    const old = Math.floor(Date.now() / 1000) - 60 * 60 - 5
    expect(verifyTelegramInitData(initData({ authDate: old }), TOKEN)).toBeNull()
  })
})

describe('telegram routes', () => {
  it('returns 503 from /auth/telegram when no token is configured', async () => {
    const app = makeApp({ telegramBotToken: '' })
    const response = await app.request('/auth/telegram', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ initData: initData() }),
    })
    expect(response.status).toBe(503)
  })

  it('verifies /auth/telegram and returns no token or hash', async () => {
    const app = makeApp()
    const response = await app.request('/auth/telegram', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ initData: initData() }),
    })
    expect(response.status).toBe(200)
    const text = await response.text()
    expect(text).not.toContain(TOKEN)
    expect(text).not.toContain('hash')
    expect(JSON.parse(text)).toEqual({
      ok: true,
      user: { id: 42, first_name: 'Test', language_code: 'am' },
    })
  })

  it('rejects a stale payload on /auth/telegram', async () => {
    const app = makeApp()
    const stale = Math.floor(Date.now() / 1000) - 60 * 60 - 5
    const response = await app.request('/auth/telegram', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ initData: initData({ authDate: stale }) }),
    })
    expect(response.status).toBe(401)
  })

  it('checks the webhook secret header and answers /start only', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true })))
    vi.stubGlobal('fetch', fetchMock)

    const app = makeApp()
    const unauthorized = await app.request('/telegram/webhook', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-telegram-bot-api-secret-token': 'wrong',
      },
      body: JSON.stringify({ message: { text: '/start', chat: { id: 7 } } }),
    })
    expect(unauthorized.status).toBe(401)
    expect(fetchMock).not.toHaveBeenCalled()

    const headers = {
      'content-type': 'application/json',
      'x-telegram-bot-api-secret-token': SECRET,
    }

    const other = await app.request('/telegram/webhook', {
      method: 'POST',
      headers,
      body: JSON.stringify({ message: { text: 'hello', chat: { id: 7 } } }),
    })
    expect(other.status).toBe(200)
    expect(fetchMock).not.toHaveBeenCalled()

    const start = await app.request('/telegram/webhook', {
      method: 'POST',
      headers,
      body: JSON.stringify({ message: { text: '/start', chat: { id: 7 } } }),
    })
    expect(start.status).toBe(200)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const request = fetchMock.mock.calls[0]?.[0] as unknown
    expect(String(request)).toContain('/sendMessage')
    const init = (fetchMock.mock.calls[0]?.[1] ?? {}) as { body?: string }
    const body = JSON.parse(init.body ?? '{}') as Record<string, unknown>
    expect(body.disable_notification).toBe(true)
    const markup = JSON.stringify(body.reply_markup)
    expect(markup).toContain('"web_app"')
    expect(markup).toContain(MINI_APP)
    expect(markup).toContain('Not now')
    expect(JSON.stringify(body)).not.toContain(TOKEN)

    vi.unstubAllGlobals()
  })
})
