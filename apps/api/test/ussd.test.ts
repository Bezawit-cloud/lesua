import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Hono } from 'hono'
import { createApp } from '../src/app.js'
import { decryptJson } from '../src/report/crypto.js'
import { USSD_BANNER } from '../src/ussd/text.js'
import { createTestDb, type TestDb } from './helpers/pglite.js'

const REPORT_KEY = Buffer.alloc(32, 29)
const PHONE = '0911000300'
const PIN = '4729'

let db: TestDb
let app: Hono
let now: Date

beforeEach(async () => {
  db = await createTestDb({ seed: true })
  now = new Date('2026-12-03T10:00:00Z')
  app = createApp({
    db,
    webDist: '/nonexistent',
    reportKey: REPORT_KEY,
    clock: () => now,
    pinHashRounds: 4,
    rateLimit: false,
  })
})

afterEach(async () => {
  await db.close()
})

async function postUssd(sessionId: string, text: string): Promise<string> {
  const response = await app.request('/ussd', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sessionId, text }),
  })
  expect(response.status).toBe(200)
  return response.text()
}

function caseCodeFrom(screen: string): string {
  const match = screen.match(/Case code:\s*([A-Z0-9-]+)/)
  if (!match) throw new Error('case code not found')
  return match[1]
}

describe('USSD-style simulator', () => {
  it('runs all six screens and creates a USSD referral with only the chosen fields', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    try {
      const session = 'full-run'
      const screens: string[] = []
      screens.push(await postUssd(session, ''))
      screens.push(await postUssd(session, '2')) // English
      screens.push(await postUssd(session, '1')) // medical
      screens.push(await postUssd(session, '1')) // call
      screens.push(await postUssd(session, PHONE))
      screens.push(await postUssd(session, '1')) // agree
      screens.push(await postUssd(session, PIN))
      screens.push(await postUssd(session, '1')) // send

      for (const screen of screens) {
        expect(screen).toContain(USSD_BANNER)
        expect(screen).not.toContain(PHONE)
      }

      const sent = screens.at(-1) ?? ''
      expect(sent).toContain('Case code:')
      expect(sent).toContain('Keep the 4-digit PIN')
      const caseCode = caseCodeFrom(sent)

      const referrals = await db.query<{
        id: string
        channel: string
        need: string
        fields_shared: string[]
        payload_enc: string
      }>(
        'select id, channel, need, fields_shared, payload_enc from referrals where channel = $1 order by seq desc limit 1',
        ['ussd'],
      )
      expect(referrals.rows).toHaveLength(1)
      const referral = referrals.rows[0]
      expect(referral.channel).toBe('ussd')
      expect(referral.need).toBe('medical')
      expect([...referral.fields_shared].sort()).toEqual([
        'contact_preference',
        'language',
        'need',
      ])
      const payload = decryptJson<Record<string, string>>(
        REPORT_KEY,
        referral.payload_enc,
        `referral:${referral.id}`,
      )
      expect(payload).toEqual({
        need: 'medical',
        language: 'en',
        contact_preference: 'call',
      })
      expect(JSON.stringify(payload)).not.toContain(PHONE)

      const tables = [
        ...(await db.query('select * from reports')).rows,
        ...(await db.query('select * from referrals')).rows,
        ...(await db.query('select * from consent_records')).rows,
        ...(await db.query('select * from status_events')).rows,
        ...(await db.query('select * from audit_log')).rows,
      ]
      expect(JSON.stringify(tables).includes(PHONE)).toBe(false)

      const logged = logSpy.mock.calls.map((args) => args.map(String).join(' ')).join('\n')
      expect(logged.includes(PHONE)).toBe(false)

      const status = await app.request('/reports/status', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ case_code: caseCode, pin: PIN }),
      })
      expect(status.status).toBe(200)
      const statusBody = (await status.json()) as {
        referrals: Array<{ channel: string; need: string }>
      }
      expect(statusBody.referrals[0]).toMatchObject({ channel: 'ussd', need: 'medical' })

      const withdraw = await app.request('/reports/withdraw', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ case_code: caseCode, pin: PIN }),
      })
      expect(withdraw.status).toBe(200)
      expect(((await withdraw.json()) as { withdrawn: boolean }).withdrawn).toBe(true)
    } finally {
      logSpy.mockRestore()
    }
  })

  it('expires the session after two minutes without input', async () => {
    const session = 'timeout-run'
    await postUssd(session, '')
    await postUssd(session, '2')
    now = new Date(now.getTime() + 2 * 60 * 1000 + 1)
    const expired = await postUssd(session, '1')
    expect(expired).toContain(USSD_BANNER)
    expect(expired).toContain('expired')
    expect(expired).toContain('1 አማርኛ')
  })

  it('re-shows the same screen for invalid digits', async () => {
    const session = 'invalid-run'
    const first = await postUssd(session, '')
    expect(first).toContain('1 አማርኛ')
    const invalid = await postUssd(session, '9')
    expect(invalid).toContain('Invalid choice')
    expect(invalid).toContain('1 አማርኛ')
    const next = await postUssd(session, '2')
    expect(next).toContain('What kind of support')
  })

  it('never asks for a phone number when no contact is chosen', async () => {
    const session = 'no-contact'
    await postUssd(session, '')
    await postUssd(session, '2')
    await postUssd(session, '3') // legal
    const consent = await postUssd(session, '3') // no contact
    expect(consent).toContain('These are the exact fields')
    expect(consent).toContain('No contact')
    expect(consent).not.toContain('Enter a phone number')
    expect(consent).toContain('1 Agree')
  })

  it('renders Amharic screens after choosing Amharic', async () => {
    const session = 'amharic-run'
    await postUssd(session, '')
    const screen = await postUssd(session, '1')
    expect(screen).toContain('ምን ዓይነት ድጋፍ')
    expect(screen).toContain('ሕክምና')
  })

  it('shows English with a preview note for Oromo and Tigrinya', async () => {
    const session = 'preview-language'
    await postUssd(session, '')
    const oromo = await postUssd(session, '3')
    expect(oromo).toContain('Preview: translation pending')
    expect(oromo).toContain('What kind of support')

    const tigrinya = 'preview-ti'
    await postUssd(tigrinya, '')
    const tigrinyaScreen = await postUssd(tigrinya, '4')
    expect(tigrinyaScreen).toContain('Preview: translation pending')
    expect(tigrinyaScreen).toContain('What kind of support')
  })

  it('serves the simulator page with the banner and honest wording', async () => {
    const response = await app.request('/ussd-sim')
    expect(response.status).toBe(200)
    const html = await response.text()
    expect(html).toContain(USSD_BANNER)
    expect(html).toContain('USSD-style simulator')
    expect(html).toContain('Not connected to an operator')
    expect(html).not.toContain('works on any phone')
    expect(html).not.toContain('live USSD service')
  })
})
