import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { Hono } from 'hono'
import { createApp } from '../src/app.js'
import { createTestDb, type TestDb } from './helpers/pglite.js'

const SIMULATED = '66666666-6666-4666-8666-666666666666'
const MARKER = 'LOG-SECRET-MARKER-DO-NOT-PRINT'
const PIN = '482913'

let db: TestDb
let app: Hono

beforeAll(async () => {
  db = await createTestDb({ seed: true })
  app = createApp({
    db,
    webDist: '/nonexistent',
    reportKey: Buffer.alloc(32, 31),
    pinHashRounds: 4,
    clock: () => new Date('2026-12-02T09:00:00Z'),
  })
})

afterAll(async () => {
  await db.close()
})

async function postJson(path: string, body: unknown): Promise<Response> {
  return app.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('request logging', () => {
  it('records method, path, status and duration only, never request bodies or codes', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {})

    try {
      const submitted = await postJson('/reports/submit', {
        pathway: 'support_request',
        age_group: '25-34',
        language: 'en',
        pin: PIN,
        destinations: [
          {
            destination_id: SIMULATED,
            need: 'legal',
            fields: {
              age_group: '25-34',
              need_summary: MARKER,
              district: 'Bole',
            },
            consent: {
              fields_consented: ['age_group', 'need_summary', 'district'],
              consent_text_version: 'demo-v1',
            },
          },
        ],
      })
      expect(submitted.status).toBe(201)
      const caseCode = ((await submitted.json()) as { case_code: string }).case_code

      const status = await postJson('/reports/status', { case_code: caseCode, pin: PIN })
      expect(status.status).toBe(200)

      const lines = spy.mock.calls.map((args) => args.map((arg) => String(arg)).join(' '))
      expect(lines.length).toBeGreaterThanOrEqual(2)

      const joined = lines.join('\n')
      expect(joined).not.toContain(MARKER)
      expect(joined).not.toContain(PIN)
      expect(joined).not.toContain(caseCode)
      expect(joined).not.toContain('Bole')
      expect(joined).not.toContain('need_summary')
      expect(joined).not.toContain('127.0.0.1')
      expect(joined).not.toContain('::1')

      for (const line of lines) {
        expect(line).toMatch(/^(GET|POST|PATCH) \/[^ ]* \d{3} \d+ms$/)
      }
    } finally {
      spy.mockRestore()
    }
  })
})
