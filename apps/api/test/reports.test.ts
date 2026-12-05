import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import bcrypt from 'bcryptjs'
import type { Hono } from 'hono'
import { createApp, type AppOptions } from '../src/app.js'
import { decryptJson } from '../src/report/crypto.js'
import { createTestDb, type TestDb } from './helpers/pglite.js'
import { seedTestRecipients, TEST_RECIPIENTS } from './helpers/recipients.js'

const SIMULATED = '66666666-6666-4666-8666-666666666666'
const LEGAL = TEST_RECIPIENTS.legal
const SECOND_DESTINATION = TEST_RECIPIENTS.second
const REPORT_KEY = Buffer.alloc(32, 11)
const ADMIN_EMAIL = 'admin@example.invalid'
const ADMIN_PASSWORD = 'test-admin-password'
const FIXED_DAY = new Date('2026-12-02T15:30:00Z')

let db: TestDb
let adminHash: string

beforeAll(async () => {
  db = await createTestDb({ seed: true })
  await seedTestRecipients(db)
  adminHash = await bcrypt.hash(ADMIN_PASSWORD, 4)
})

afterAll(async () => {
  await db.close()
})

function appFor(overrides: Partial<AppOptions> = {}): Hono {
  return createApp({
    db,
    webDist: '/nonexistent',
    reportKey: REPORT_KEY,
    adminEmail: ADMIN_EMAIL,
    adminPasswordHash: adminHash,
    adminSessionSecret: Buffer.alloc(32, 9),
    pinHashRounds: 4,
    clock: () => FIXED_DAY,
    ...overrides,
  })
}

async function postJson(app: Hono, path: string, body: unknown): Promise<Response> {
  return app.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function destination(
  destinationId: string,
  need: string,
  fields: Record<string, string>,
  extraConsent: string[] = [],
): Record<string, unknown> {
  return {
    destination_id: destinationId,
    need,
    fields,
    consent: {
      fields_consented: [...Object.keys(fields), ...extraConsent],
      consent_text_version: 'demo-v1',
    },
  }
}

function basePayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    pathway: 'support_request',
    age_group: '25-34',
    language: 'en',
    pin: '1234',
    destinations: [
      destination(SIMULATED, 'psychosocial', {
        age_group: '25-34',
        need_summary: 'I need someone to talk to.',
        district: 'Bole',
      }),
      destination(LEGAL, 'legal', {
        age_group: '25-34',
        safe_contact: 'Call after 5pm.',
      }),
    ],
    ...overrides,
  }
}

async function submit(app: Hono, payload = basePayload()): Promise<string> {
  const response = await postJson(app, '/reports/submit', payload)
  const body = (await response.json()) as { case_code?: string }
  if (!body.case_code) throw new Error(`submit failed with ${response.status}`)
  return body.case_code
}

async function reportIdFor(caseCode: string): Promise<string> {
  const result = await db.query<{ id: string }>('select id from reports where case_code = $1', [
    caseCode,
  ])
  const id = result.rows[0]?.id
  if (!id) throw new Error('report not found')
  return id
}

async function login(app: Hono): Promise<string> {
  const response = await postJson(app, '/admin/login', {
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  })
  const cookie = response.headers.get('set-cookie')
  if (!cookie) throw new Error(`login failed with ${response.status}`)
  return cookie.split(';')[0]
}

async function adminGet(app: Hono, path: string, cookie: string): Promise<Response> {
  return app.request(path, { headers: { cookie } })
}

describe('support-request submit and status', () => {
  it('round trips a case code and PIN and returns only the case code on submit', async () => {
    const app = appFor()
    const response = await postJson(app, '/reports/submit', basePayload())
    expect(response.status).toBe(201)
    const submitted = (await response.json()) as Record<string, unknown>
    expect(Object.keys(submitted)).toEqual(['case_code'])
    const caseCode = submitted.case_code as string
    expect(caseCode).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/)

    const status = await postJson(app, '/reports/status', { case_code: caseCode, pin: '1234' })
    expect(status.status).toBe(200)
    const body = (await status.json()) as {
      case_code: string
      withdrawable: boolean
      recipient_has_received: boolean
      referrals: Array<{ status: string; events: Array<{ status: string }> }>
    }
    expect(body.case_code).toBe(caseCode)
    expect(body.referrals).toHaveLength(2)
    expect(body.withdrawable).toBe(true)
    expect(body.recipient_has_received).toBe(false)
    for (const referral of body.referrals) {
      expect(referral.status).toBe('submitted')
      expect(referral.events[0].status).toBe('submitted')
    }
  })

  it('returns the same generic response for a wrong PIN and an unknown case code', async () => {
    const app = appFor()
    const caseCode = await submit(app)

    const wrongPin = await postJson(app, '/reports/status', { case_code: caseCode, pin: '9999' })
    const wrongCode = await postJson(app, '/reports/status', {
      case_code: 'AAAA-BBBB-CCCC',
      pin: '1234',
    })

    expect(wrongPin.status).toBe(401)
    expect(wrongCode.status).toBe(401)
    expect(await wrongPin.json()).toEqual(await wrongCode.json())
  })
})

describe('consent and the under-18 stop', () => {
  it('creates one referral per need when the same recipient is chosen twice', async () => {
    const app = appFor()
    const response = await postJson(
      app,
      '/reports/submit',
      basePayload({
        destinations: [
          destination(SIMULATED, 'medical', { age_group: '25-34' }),
          destination(SIMULATED, 'legal', { age_group: '25-34' }),
        ],
      }),
    )
    expect(response.status).toBe(201)
    const body = (await response.json()) as { case_code: string }

    const reportId = await reportIdFor(body.case_code)
    const referrals = await db.query<{ need: string; destination_id: string }>(
      'select need, destination_id from referrals where report_id = $1 order by seq',
      [reportId],
    )
    expect(referrals.rows).toEqual([
      { need: 'medical', destination_id: SIMULATED },
      { need: 'legal', destination_id: SIMULATED },
    ])
  })

  it('rejects the same need twice for one recipient', async () => {
    const app = appFor()
    const response = await postJson(
      app,
      '/reports/submit',
      basePayload({
        destinations: [
          destination(SIMULATED, 'medical', { age_group: '25-34' }),
          destination(SIMULATED, 'medical', { age_group: '25-34' }),
        ],
      }),
    )
    expect(response.status).toBe(400)
  })

  it('rejects a consent list that does not exactly equal the shared fields', async () => {
    const app = appFor()
    const before = await db.count('select count(*)::int as count from reports')

    const missingField = await postJson(
      app,
      '/reports/submit',
      basePayload({
        destinations: [
          {
            destination_id: SIMULATED,
            need: 'legal',
            fields: { age_group: '25-34', district: 'Bole' },
            consent: {
              fields_consented: ['age_group'],
              consent_text_version: 'demo-v1',
            },
          },
        ],
      }),
    )
    expect(missingField.status).toBe(400)

    const extraField = await postJson(
      app,
      '/reports/submit',
      basePayload({
        destinations: [
          destination(SIMULATED, 'legal', { age_group: '25-34' }, ['safe_contact']),
        ],
      }),
    )
    expect(extraField.status).toBe(400)

    const after = await db.count('select count(*)::int as count from reports')
    expect(after).toBe(before)
  })

  it('rejects an under-18 age group with a stop code and stores nothing', async () => {
    const app = appFor()
    const before = await db.count('select count(*)::int as count from reports')

    for (const age of ['17', 'under_18', '13-17']) {
      const response = await postJson(app, '/reports/submit', basePayload({ age_group: age }))
      expect(response.status).toBe(403)
      const body = (await response.json()) as Record<string, unknown>
      expect(body.stop_code).toBe('UNDER_18_STOP')
      expect(body.error).toBe('under_18')
    }

    const after = await db.count('select count(*)::int as count from reports')
    expect(after).toBe(before)
  })
})

describe('per-referral payloads', () => {
  it('decrypts only the fields each destination was given', async () => {
    const app = appFor()
    const caseCode = await submit(app)
    const reportId = await reportIdFor(caseCode)

    const referrals = await db.query<{
      id: string
      destination_id: string
      fields_shared: string[]
      payload_enc: string
    }>(
      `select id, destination_id, fields_shared, payload_enc
         from referrals where report_id = $1 order by seq`,
      [reportId],
    )
    expect(referrals.rows).toHaveLength(2)

    const byDestination = new Map(referrals.rows.map((row) => [row.destination_id, row]))
    const simulated = byDestination.get(SIMULATED)
    const legal = byDestination.get(LEGAL)
    expect(simulated).toBeDefined()
    expect(legal).toBeDefined()

    const simulatedPayload = decryptJson<Record<string, string>>(
      REPORT_KEY,
      simulated!.payload_enc,
      `referral:${simulated!.id}`,
    )
    const legalPayload = decryptJson<Record<string, string>>(
      REPORT_KEY,
      legal!.payload_enc,
      `referral:${legal!.id}`,
    )

    expect(Object.keys(simulatedPayload).sort()).toEqual([...simulated!.fields_shared].sort())
    expect(Object.keys(legalPayload).sort()).toEqual([...legal!.fields_shared].sort())
    expect(simulatedPayload.need_summary).toBe('I need someone to talk to.')
    expect(simulatedPayload.safe_contact).toBeUndefined()
    expect(legalPayload.safe_contact).toBe('Call after 5pm.')
    expect(legalPayload.need_summary).toBeUndefined()

    // Ciphertext is one string and does not contain the shared values in the clear.
    expect(simulated!.payload_enc).not.toContain('I need someone to talk to.')
    expect(legal!.payload_enc).not.toContain('Call after 5pm.')

    // The admin detail route applies the same field limit.
    const cookie = await login(app)
    const simulatedDetail = await adminGet(
      app,
      `/admin/referrals/${simulated!.id}`,
      cookie,
    )
    expect(simulatedDetail.status).toBe(200)
    const simulatedBody = (await simulatedDetail.json()) as {
      fields: Record<string, string>
      fields_shared: string[]
    }
    expect(Object.keys(simulatedBody.fields).sort()).toEqual([...simulatedBody.fields_shared].sort())
    expect(simulatedBody.fields.safe_contact).toBeUndefined()

    const legalDetail = await adminGet(app, `/admin/referrals/${legal!.id}`, cookie)
    const legalBody = (await legalDetail.json()) as { fields: Record<string, string> }
    expect(legalBody.fields.need_summary).toBeUndefined()
    expect(legalBody.fields.safe_contact).toBe('Call after 5pm.')
  })
})

describe('identity separation', () => {
  it('has no user link on reports or referrals and no foreign key to users', async () => {
    const app = appFor()
    const caseCode = await submit(app)

    const reportColumns = await db.query<{ column_name: string }>(
      `select column_name from information_schema.columns
        where table_schema = 'public' and table_name = 'reports'`,
    )
    const names = reportColumns.rows.map((row) => row.column_name)
    expect(names).not.toContain('user_id')
    expect(names).not.toContain('narrative')
    expect(names).not.toContain('contact')

    const userLikeColumns = await db.count(`
      select count(*)::int as count
        from information_schema.columns
       where table_schema = 'public'
         and table_name in ('reports', 'referrals', 'consent_records', 'status_events', 'audit_log')
         and (column_name like '%user%' or column_name in ('tg_hash', 'telegram_id', 'author_id'))
    `)
    expect(userLikeColumns).toBe(0)

    const userForeignKeys = await db.count(`
      select count(*)::int as count
        from pg_constraint c
        join pg_class t on t.oid = c.conrelid
        join pg_class r on r.oid = c.confrelid
       where c.contype = 'f'
         and t.relname in ('reports', 'referrals', 'consent_records', 'status_events', 'audit_log')
         and r.relname = 'users'
    `)
    expect(userForeignKeys).toBe(0)

    // No plaintext from the referral appears in the stored ciphertext.
    const reportId = await reportIdFor(caseCode)
    const payloads = await db.query<{ payload_enc: string }>(
      'select payload_enc from referrals where report_id = $1',
      [reportId],
    )
    for (const payload of payloads.rows) {
      expect(payload.payload_enc).not.toContain('Bole')
      expect(payload.payload_enc).not.toContain('Call after 5pm.')
    }
  })
})

describe('withdraw', () => {
  it('withdraws every referral while all are submitted and never deletes rows', async () => {
    const app = appFor()
    const caseCode = await submit(app)
    const reportId = await reportIdFor(caseCode)
    const beforeReferrals = await db.count(
      'select count(*)::int as count from referrals where report_id = $1',
      [reportId],
    )

    const response = await postJson(app, '/reports/withdraw', { case_code: caseCode, pin: '1234' })
    expect(response.status).toBe(200)
    const body = (await response.json()) as { withdrawn: boolean }
    expect(body.withdrawn).toBe(true)

    const statuses = await db.query<{ status: string }>(
      'select status from referrals where report_id = $1',
      [reportId],
    )
    expect(statuses.rows.map((row) => row.status)).toEqual(['withdrawn', 'withdrawn'])

    const afterReferrals = await db.count(
      'select count(*)::int as count from referrals where report_id = $1',
      [reportId],
    )
    expect(afterReferrals).toBe(beforeReferrals)

    const withdrawnEvents = await db.count(
      `select count(*)::int as count
         from status_events e
         join referrals r on r.id = e.referral_id
        where r.report_id = $1 and e.status = 'withdrawn'`,
      [reportId],
    )
    expect(withdrawnEvents).toBe(2)
  })

  it('refuses after a recipient has it, keeps every row, and returns the public contact', async () => {
    const app = appFor()
    const caseCode = await submit(app)
    const reportId = await reportIdFor(caseCode)

    const received = await db.query<{ id: string }>(
      'select id from referrals where report_id = $1 and destination_id = $2',
      [reportId, SIMULATED],
    )
    const receivedId = received.rows[0].id
    await db.query(
      `update referrals set status = 'received', acknowledged_on = $2::date where id = $1`,
      [receivedId, '2026-12-02'],
    )
    await db.query(
      `insert into status_events (referral_id, status, note, created_on)
       values ($1, 'received', 'Simulated admin update.', $2::date)`,
      [receivedId, '2026-12-02'],
    )

    const beforeReferrals = await db.count(
      'select count(*)::int as count from referrals where report_id = $1',
      [reportId],
    )
    const beforeEvents = await db.count(
      `select count(*)::int as count from status_events e
        join referrals r on r.id = e.referral_id where r.report_id = $1`,
      [reportId],
    )

    const response = await postJson(app, '/reports/withdraw', { case_code: caseCode, pin: '1234' })
    expect(response.status).toBe(409)
    const body = (await response.json()) as {
      error: string
      message: string
      recipients: Array<{ provider: { name: string } }>
    }
    expect(body.error).toBe('recipient_has_it')
    expect(body.message.toLowerCase()).toContain('simulated recipient')
    expect(body.message.toLowerCase()).toContain('not be withdrawn or erased')
    expect(body.recipients[0].provider.name).toBe('Simulated Recipient (demo)')

    const afterReferrals = await db.count(
      'select count(*)::int as count from referrals where report_id = $1',
      [reportId],
    )
    const afterEvents = await db.count(
      `select count(*)::int as count from status_events e
        join referrals r on r.id = e.referral_id where r.report_id = $1`,
      [reportId],
    )
    expect(afterReferrals).toBe(beforeReferrals)
    expect(afterEvents).toBe(beforeEvents)
  })
})

describe('PIN lockout', () => {
  it('locks for 15 minutes after five wrong PINs, even when the next PIN is correct', async () => {
    let now = new Date('2026-12-02T10:00:00Z')
    const app = appFor({ clock: () => now })
    const caseCode = await submit(app)

    const statuses: number[] = []
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await postJson(app, '/reports/status', {
        case_code: caseCode,
        pin: '9999',
      })
      statuses.push(response.status)
    }
    expect(statuses.slice(0, 4)).toEqual([401, 401, 401, 401])
    expect(statuses[4]).toBe(429)

    const whileLocked = await postJson(app, '/reports/status', {
      case_code: caseCode,
      pin: '1234',
    })
    expect(whileLocked.status).toBe(429)

    now = new Date(now.getTime() + 15 * 60 * 1000 + 1000)
    const afterWindow = await postJson(app, '/reports/status', {
      case_code: caseCode,
      pin: '1234',
    })
    expect(afterWindow.status).toBe(200)

    // A correct PIN resets the counter: four more wrong PINs do not lock it.
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const response = await postJson(app, '/reports/status', {
        case_code: caseCode,
        pin: '9999',
      })
      expect(response.status).toBe(401)
    }
    const stillOpen = await postJson(app, '/reports/status', {
      case_code: caseCode,
      pin: '1234',
    })
    expect(stillOpen.status).toBe(200)
  })
})

describe('day precision', () => {
  it('stores only dates and no clock times in report tables', async () => {
    let now = new Date('2026-06-01T23:59:59Z')
    const app = appFor({ clock: () => now })
    const caseCode = await submit(app)
    const reportId = await reportIdFor(caseCode)

    const reportDay = await db.query<{ day: string }>(
      `select to_char(created_on, 'YYYY-MM-DD') as day from reports where case_code = $1`,
      [caseCode],
    )
    expect(reportDay.rows[0].day).toBe('2026-06-01')

    for (const { table, column, filter } of [
      { table: 'referrals', column: 'created_on', filter: 'report_id = $1' },
      {
        table: 'consent_records',
        column: 'consented_on',
        filter: 'referral_id in (select id from referrals where report_id = $1)',
      },
      {
        table: 'status_events',
        column: 'created_on',
        filter: 'referral_id in (select id from referrals where report_id = $1)',
      },
    ] as const) {
      const days = await db.query<{ day: string }>(
        `select distinct to_char(${column}, 'YYYY-MM-DD') as day from ${table} where ${filter}`,
        [reportId],
      )
      expect(days.rows.map((row) => row.day)).toEqual(['2026-06-01'])
    }

    const timestamps = await db.count(`
      select count(*)::int as count from information_schema.columns
       where table_schema = 'public'
         and table_name in ('reports', 'referrals', 'consent_records', 'status_events', 'audit_log')
         and data_type like 'timestamp%'
    `)
    expect(timestamps).toBe(0)
  })
})

describe('drafts, provider directory and rate limiting', () => {
  it('keeps drafts in memory and never writes them to the database', async () => {
    const app = appFor()
    const before = await db.count('select count(*)::int as count from reports')

    const created = await postJson(app, '/reports/draft', { step: 1, age_group: '25-34' })
    expect(created.status).toBe(201)
    const createdBody = (await created.json()) as { draft_id: string; expires_in_seconds: number }
    expect(createdBody.draft_id).toBeTruthy()
    expect(createdBody.expires_in_seconds).toBeGreaterThan(0)

    const updated = await app.request(`/reports/${createdBody.draft_id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ step: 2 }),
    })
    expect(updated.status).toBe(200)

    const missing = await app.request('/reports/does-not-exist', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ step: 2 }),
    })
    expect(missing.status).toBe(404)

    const after = await db.count('select count(*)::int as count from reports')
    expect(after).toBe(before)
  })

  it('reads the provider directory with category and language filters', async () => {
    const app = appFor()
    const response = await app.request('/providers?category=medical&lang=en')
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      providers: Array<{ name: string; phone: string | null; description_text: string | null }>
    }
    expect(body.providers.length).toBeGreaterThan(0)
    expect(body.providers.some((provider) => provider.name === 'Simulated Recipient (demo)')).toBe(
      true,
    )
    expect(body.providers.every((provider) => provider.phone === null)).toBe(true)
    expect(body.providers.every((provider) => provider.description_text !== null)).toBe(true)

    const invalid = await app.request('/providers?lang=xx')
    expect(invalid.status).toBe(400)
  })

  it('rate limits report endpoints without storing a client identifier', async () => {
    let now = new Date('2026-12-02T10:00:00Z')
    const app = appFor({ rateLimit: { limit: 2, windowMs: 60_000 }, clock: () => now })

    const first = await postJson(app, '/reports/status', {
      case_code: 'AAAA-BBBB-CCCC',
      pin: '1234',
    })
    const second = await postJson(app, '/reports/status', {
      case_code: 'AAAA-BBBB-CCCC',
      pin: '1234',
    })
    const third = await postJson(app, '/reports/status', {
      case_code: 'AAAA-BBBB-CCCC',
      pin: '1234',
    })

    expect(first.status).toBe(401)
    expect(second.status).toBe(401)
    expect(third.status).toBe(429)
    expect(third.headers.get('retry-after')).toBeTruthy()
    now = new Date(now.getTime() + 60_000 + 1)
  })

  it('stores only a hash of the optional recovery word and recovers the case code with it', async () => {
    const app = appFor()
    const submit = await app.request('/reports/submit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        pathway: 'support_request',
        age_group: '25-34',
        language: 'en',
        pin: '1234',
        recovery_word: 'sunrise over entoto',
        channel: 'telegram',
        destinations: [
          {
            destination_id: SIMULATED,
            need: 'legal',
            fields: { age_group: '25-34', district: 'Bole' },
            consent: {
              fields_consented: ['age_group', 'district'],
              consent_text_version: 'demo-v1',
            },
          },
        ],
      }),
    })
    if (submit.status !== 201) console.log('SUBMIT BODY', await submit.clone().text())
    expect(submit.status).toBe(201)
    const { case_code } = (await submit.json()) as { case_code: string }

    // The plaintext word is nowhere in the report rows.
    const rows = await db.query<{ recovery_hash: string | null }>(
      'select recovery_hash from reports where case_code = $1',
      [case_code],
    )
    expect(rows.rows[0].recovery_hash).toBeTruthy()
    expect(rows.rows[0].recovery_hash).not.toContain('sunrise')
    expect(JSON.stringify(rows.rows)).not.toContain('sunrise over entoto')

    const recover = await app.request('/reports/recover', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ recovery_word: 'Sunrise Over Entoto' }),
    })
    expect(recover.status).toBe(200)
    const recovered = (await recover.json()) as {
      found: boolean
      case_code: string
      status?: { case_code: string; referrals: unknown[]; withdrawable: boolean }
    }
    expect(recovered.found).toBe(true)
    expect(recovered.case_code).toBe(case_code)
    // The word lets her read her own status without the PIN.
    expect(recovered.status?.case_code).toBe(case_code)
    expect(Array.isArray(recovered.status?.referrals)).toBe(true)
    expect(recovered.status?.referrals.length).toBeGreaterThan(0)

    // A wrong word gets the same generic response; nothing is changed.
    const wrong = await app.request('/reports/recover', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ recovery_word: 'not my word' }),
    })
    expect(wrong.status).toBe(200)
    expect((await wrong.json()) as { found: boolean }).toEqual({ found: false })

    // Too short is refused with the same generic response.
    const short = await app.request('/reports/recover', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ recovery_word: 'ab' }),
    })
    expect(short.status).toBe(200)
    expect((await short.json()) as { found: boolean }).toEqual({ found: false })
  })

})
