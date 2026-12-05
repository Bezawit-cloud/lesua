import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'

function app() {
  return createApp({ webDist: '/nonexistent', reportKey: Buffer.alloc(32, 11) })
}

describe('security headers', () => {
  it('allows Telegram framing, blocks sniffing and sends no referrer', async () => {
    const response = await app().request('/health')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(response.headers.get('referrer-policy')).toBe('no-referrer')
    const csp = response.headers.get('content-security-policy') ?? ''
    expect(csp).toContain('frame-ancestors')
    expect(csp).toContain('https://web.telegram.org')
    expect(csp).toContain('https://telegram.org')
    expect(response.headers.get('x-frame-options')).toBeNull()
  })

  it('sends no-store on sensitive paths', async () => {
    const response = await app().request('/reports/status', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    })
    expect(response.headers.get('cache-control')).toBe('no-store')
  })
})

describe('readiness', () => {
  it('checks the database without leaking details', async () => {
    const response = await app().request('/ready')
    expect([200, 503]).toContain(response.status)
    const body = (await response.json()) as Record<string, unknown>
    expect(['ready', 'not_ready']).toContain(body.status)
    expect(JSON.stringify(body)).not.toContain('postgres://')
  })
})
