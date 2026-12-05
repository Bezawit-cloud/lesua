import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import bcrypt from 'bcryptjs'
import type { Hono } from 'hono'
import { createApp } from '../src/app.js'
import { createTestDb, type TestDb } from './helpers/pglite.js'

const ADMIN_EMAIL = 'admin@example.invalid'
const ADMIN_PASSWORD = 'opportunity-admin-password'
const REPORT_KEY = Buffer.alloc(32, 71)
const SEED_SUBMISSION = 'f1000000-0000-4000-8000-000000000001'
const FEE_ID = 'c1000000-0000-4000-8000-000000000009'
const FIXED_DAY = new Date('2026-12-04T12:00:00Z')

let db: TestDb
let app: Hono
let adminHash: string

beforeAll(async () => {
  adminHash = await bcrypt.hash(ADMIN_PASSWORD, 4)
})

beforeEach(async () => {
  db = await createTestDb({ seed: true })
  app = makeApp(db)
})

afterEach(async () => {
  await db.close()
})

function makeApp(database: TestDb, rateLimit: false | { limit: number } = false): Hono {
  return createApp({
    db: database,
    webDist: '/nonexistent',
    reportKey: REPORT_KEY,
    adminEmail: ADMIN_EMAIL,
    adminPasswordHash: adminHash,
    adminSessionSecret: Buffer.alloc(32, 7),
    pinHashRounds: 4,
    clock: () => FIXED_DAY,
    rateLimit:
      rateLimit === false
        ? false
        : {
            limit: rateLimit.limit,
            windowMs: 60_000,
            now: () => new Date('2026-12-04T12:00:00Z'),
          },
  })
}

function submissionBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    title: 'Sample Submitted Role',
    organization: 'Sample Organization',
    category: 'job',
    description: 'A synthetic role used by the submission test.',
    apply_url: 'https://example.invalid/submitted-role',
    deadline: '',
    location: 'Sample Town',
    extra_info: '',
    language: 'en',
    ...overrides,
  }
}

async function postJson(
  client: Hono,
  path: string,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<Response> {
  return client.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
}

async function login(client: Hono = app): Promise<string> {
  const response = await postJson(client, '/admin/login', {
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  })
  const cookie = response.headers.get('set-cookie')
  if (!cookie) throw new Error(`login failed with ${response.status}`)
  return cookie.split(';')[0]
}

async function submit(client: Hono, overrides: Record<string, unknown> = {}): Promise<string> {
  const response = await postJson(client, '/opportunity-submissions', submissionBody(overrides))
  expect(response.status).toBe(201)
  const body = (await response.json()) as { id: string }
  return body.id
}

async function listTitles(client: Hono = app): Promise<string[]> {
  const response = await client.request('/opportunities?lang=en')
  expect(response.status).toBe(200)
  const body = (await response.json()) as { opportunities: Array<{ title: string }> }
  return body.opportunities.map((item) => item.title)
}

async function auditActions(): Promise<string[]> {
  const result = await db.query<{ action: string }>('select action from audit_log order by seq')
  return result.rows.map((row) => row.action)
}

describe('Share an Opportunity submissions', () => {
  it('creates a pending submission and never a listing', async () => {
    const id = await submit(app, { title: 'Sample Pending Role' })

    const row = await db.query<{
      status: string
      submitted_by: string | null
      published_opportunity_id: string | null
    }>(
      `select status, submitted_by::text as submitted_by, published_opportunity_id::text
         from opportunity_submissions where id = $1`,
      [id],
    )
    expect(row.rows[0].status).toBe('pending')
    expect(row.rows[0].submitted_by).toBeNull()
    expect(row.rows[0].published_opportunity_id).toBeNull()

    const titles = await listTitles()
    expect(titles).not.toContain('Sample Pending Role')
    expect(titles).toHaveLength(11)
  })

  it('rejects phone-like text in free text', async () => {
    const response = await postJson(
      app,
      '/opportunity-submissions',
      submissionBody({ title: 'Call 0911000300 for this role' }),
    )
    expect(response.status).toBe(400)
    const body = (await response.json()) as { error: string }
    expect(body.error).toBe('phone_not_allowed')

    const count = await db.count('select count(*)::int as count from opportunity_submissions')
    expect(count).toBe(1)
  })

  it('returns status only and nothing else', async () => {
    const first = await submit(app, { title: 'Sample Secret One' })
    const second = await submit(app, { title: 'Sample Secret Two' })

    const response = await app.request(
      `/opportunity-submissions/status?ids=${first},${second}`,
    )
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      submissions: Array<{ id: string; status: string; reject_reason: string | null }>
    }
    expect(body.submissions).toHaveLength(2)
    expect(body.submissions.every((item) => item.status === 'pending')).toBe(true)
    expect(body.submissions.every((item) => item.reject_reason === null)).toBe(true)
    const serialized = JSON.stringify(body)
    expect(serialized).not.toContain('Sample Secret')
    expect(serialized).not.toContain('example.invalid')
    expect(serialized).not.toContain('description')

    expect((await app.request('/opportunity-submissions/status?ids=not-a-uuid')).status).toBe(400)
    const unknown = await app.request(
      '/opportunity-submissions/status?ids=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    )
    expect(((await unknown.json()) as { submissions: unknown[] }).submissions).toHaveLength(0)
  })

  it('rate limits submissions', async () => {
    const limited = makeApp(db, { limit: 2 })
    for (let index = 0; index < 2; index += 1) {
      const response = await postJson(
        limited,
        '/opportunity-submissions',
        submissionBody({ title: `Sample Limited Role ${index}` }),
      )
      expect(response.status).toBe(201)
    }
    const third = await postJson(
      limited,
      '/opportunity-submissions',
      submissionBody({ title: 'Sample Limited Role Three' }),
    )
    expect(third.status).toBe(429)
  })
})

describe('admin opportunity review', () => {
  it('returns 401 on every admin opportunity route without a session', async () => {
    expect((await app.request('/admin/opportunity-submissions')).status).toBe(401)
    expect((await app.request('/admin/opportunities/flagged')).status).toBe(401)
    expect(
      (await postJson(app, `/admin/opportunity-submissions/${SEED_SUBMISSION}/approve`, {})).status,
    ).toBe(401)
    expect(
      (await postJson(app, `/admin/opportunity-submissions/${SEED_SUBMISSION}/reject`, {})).status,
    ).toBe(401)
    expect(
      (await postJson(app, `/admin/opportunities/${FEE_ID}/restore`, {})).status,
    ).toBe(401)
    expect((await postJson(app, `/admin/opportunities/${FEE_ID}/hide`, {})).status).toBe(401)
  })

  it('approves a submission into a verified listing and writes an audit row', async () => {
    const cookie = await login()
    const queue = await app.request('/admin/opportunity-submissions', {
      headers: { cookie },
    })
    expect(queue.status).toBe(200)
    const queueBody = (await queue.json()) as { submissions: Array<{ id: string }> }
    expect(queueBody.submissions.some((item) => item.id === SEED_SUBMISSION)).toBe(true)

    const approved = await postJson(
      app,
      `/admin/opportunity-submissions/${SEED_SUBMISSION}/approve`,
      { verified: true },
      { cookie },
    )
    expect(approved.status).toBe(200)
    const approvedBody = (await approved.json()) as { opportunity_id: string }

    const titles = await listTitles()
    expect(titles).toContain('Sample Community Role')
    expect(titles).toHaveLength(12)

    const detail = await app.request(`/opportunities/${approvedBody.opportunity_id}?lang=en`)
    const detailBody = (await detail.json()) as {
      opportunity: { is_sample: boolean; verified_on: string | null; charges_fee: boolean }
    }
    expect(detailBody.opportunity.is_sample).toBe(false)
    expect(detailBody.opportunity.verified_on).toBe('2026-12-04')
    expect(detailBody.opportunity.charges_fee).toBe(false)

    const row = await db.query<{
      status: string
      published_opportunity_id: string | null
    }>(
      `select status, published_opportunity_id::text from opportunity_submissions where id = $1`,
      [SEED_SUBMISSION],
    )
    expect(row.rows[0].status).toBe('approved')
    expect(row.rows[0].published_opportunity_id).toBe(approvedBody.opportunity_id)

    const actions = await auditActions()
    expect(actions).toContain('opportunity_submission.approve')
  })

  it('keeps an unverified approval as a sample', async () => {
    const cookie = await login()
    const id = await submit(app, { title: 'Sample Unverified Role' })

    const approved = await postJson(
      app,
      `/admin/opportunity-submissions/${id}/approve`,
      { verified: false },
      { cookie },
    )
    expect(approved.status).toBe(200)
    const body = (await approved.json()) as { opportunity_id: string }

    const detail = await app.request(`/opportunities/${body.opportunity_id}?lang=en`)
    const detailBody = (await detail.json()) as {
      opportunity: { is_sample: boolean; verified_on: string | null }
    }
    expect(detailBody.opportunity.is_sample).toBe(true)
    expect(detailBody.opportunity.verified_on).toBeNull()
  })

  it('requires a reject reason and never publishes a rejected submission', async () => {
    const cookie = await login()
    const id = await submit(app, { title: 'Sample Rejected Role' })

    const noReason = await postJson(
      app,
      `/admin/opportunity-submissions/${id}/reject`,
      {},
      { cookie },
    )
    expect(noReason.status).toBe(400)

    const rejected = await postJson(
      app,
      `/admin/opportunity-submissions/${id}/reject`,
      { reason: 'scam' },
      { cookie },
    )
    expect(rejected.status).toBe(200)

    const titles = await listTitles()
    expect(titles).not.toContain('Sample Rejected Role')
    expect(titles).toHaveLength(11)

    const row = await db.query<{ status: string; reject_reason: string }>(
      `select status, reject_reason from opportunity_submissions where id = $1`,
      [id],
    )
    expect(row.rows[0].status).toBe('rejected')
    expect(row.rows[0].reject_reason).toBe('scam')

    const actions = await auditActions()
    expect(actions).toContain('opportunity_submission.reject')
  })

  it('lists flagged listings, hides them and restores them with audit rows', async () => {
    const cookie = await login()
    for (const reason of ['misleading', 'asks_for_payment', 'suspicious_contact']) {
      const flagged = await postJson(app, '/opportunities/flag', {
        opportunity_id: FEE_ID,
        reason,
      })
      expect(flagged.status).toBe(201)
    }

    const flaggedList = await app.request('/admin/opportunities/flagged', {
      headers: { cookie },
    })
    expect(flaggedList.status).toBe(200)
    const flaggedBody = (await flaggedList.json()) as {
      listings: Array<{ id: string; open_flags: number }>
    }
    expect(flaggedBody.listings).toHaveLength(1)
    expect(flaggedBody.listings[0].id).toBe(FEE_ID)
    expect(flaggedBody.listings[0].open_flags).toBe(3)

    const hidden = await postJson(
      app,
      `/admin/opportunities/${FEE_ID}/hide`,
      {},
      { cookie },
    )
    expect(hidden.status).toBe(200)
    expect(await listTitles()).not.toContain('Sample Digital Skills Course')

    const restored = await postJson(
      app,
      `/admin/opportunities/${FEE_ID}/restore`,
      {},
      { cookie },
    )
    expect(restored.status).toBe(200)
    expect(await listTitles()).toContain('Sample Digital Skills Course')

    const row = await db.query<{ status: string }>(
      'select status from opportunities where id = $1',
      [FEE_ID],
    )
    expect(row.rows[0].status).toBe('approved')
    const open = await db.count(
      `select count(*)::int as count from opportunity_flags
        where opportunity_id = $1 and status = 'open'`,
      [FEE_ID],
    )
    expect(open).toBe(0)

    const actions = await auditActions()
    expect(actions).toContain('opportunity.hide')
    expect(actions).toContain('opportunity.restore')
  })
})
