import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import bcrypt from 'bcryptjs'
import type { Hono } from 'hono'
import { createApp, type AppOptions } from '../src/app.js'
import { createTestDb, type TestDb } from './helpers/pglite.js'

const REPORT_KEY = Buffer.alloc(32, 21)
const ADMIN_EMAIL = 'admin@example.invalid'
const ADMIN_PASSWORD = 'test-admin-password'
const FIXED_DAY = new Date('2026-12-02T12:00:00Z')
const SEED_REFERRAL = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1'

let db: TestDb
let app: Hono
let adminHash: string

beforeAll(async () => {
  db = await createTestDb({ seed: true })
  adminHash = await bcrypt.hash(ADMIN_PASSWORD, 4)
  app = createApp({
    db,
    webDist: '/nonexistent',
    reportKey: REPORT_KEY,
    adminEmail: ADMIN_EMAIL,
    adminPasswordHash: adminHash,
    adminSessionSecret: Buffer.alloc(32, 7),
    pinHashRounds: 4,
    clock: () => FIXED_DAY,
  })
})

afterAll(async () => {
  await db.close()
})

async function postJson(
  path: string,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<Response> {
  return app.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
}

async function login(): Promise<string> {
  const response = await postJson('/admin/login', {
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  })
  const cookie = response.headers.get('set-cookie')
  if (!cookie) throw new Error(`login failed with ${response.status}`)
  return cookie.split(';')[0]
}

async function auditCount(): Promise<number> {
  return db.count('select count(*)::int as count from audit_log')
}

async function latestAudit(): Promise<{
  admin_id: string
  action: string
  target: string
  day: string
}> {
  const result = await db.query<{
    admin_id: string
    action: string
    target: string
    day: string
  }>(
    `select admin_id, action, target, to_char(at, 'YYYY-MM-DD') as day
       from audit_log order by seq desc limit 1`,
  )
  return result.rows[0]
}

describe('admin authentication', () => {
  it('returns 401 on admin reads and writes without a session', async () => {
    const list = await app.request('/admin/referrals')
    expect(list.status).toBe(401)

    const detail = await app.request(`/admin/referrals/${SEED_REFERRAL}`)
    expect(detail.status).toBe(401)

    const status = await postJson(`/admin/referrals/${SEED_REFERRAL}/status`, {
      status: 'received',
    })
    expect(status.status).toBe(401)
  })

  it('sets a signed httpOnly admin cookie only for the configured credentials', async () => {
    const wrongEmail = await postJson('/admin/login', {
      email: 'someone@example.invalid',
      password: ADMIN_PASSWORD,
    })
    expect(wrongEmail.status).toBe(401)

    const wrongPassword = await postJson('/admin/login', {
      email: ADMIN_EMAIL,
      password: 'not-the-password',
    })
    expect(wrongPassword.status).toBe(401)

    const good = await postJson('/admin/login', {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    })
    expect(good.status).toBe(200)
    const setCookie = good.headers.get('set-cookie') ?? ''
    expect(setCookie).toContain('leswa_admin_session=')
    expect(setCookie.toLowerCase()).toContain('httponly')
    expect(setCookie).toContain('SameSite=Strict')
    expect(setCookie).toContain('Path=/admin')
  })
})

describe('admin referrals', () => {
  it('lists referrals without payloads or case codes and audits the read', async () => {
    const cookie = await login()
    const before = await auditCount()

    const response = await app.request('/admin/referrals', { headers: { cookie } })
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      referrals: Array<Record<string, unknown>>
    }
    expect(body.referrals.length).toBeGreaterThanOrEqual(4)
    for (const referral of body.referrals) {
      expect(referral).toHaveProperty('report_id')
      expect(referral).toHaveProperty('provider')
      expect(referral).not.toHaveProperty('payload_enc')
      expect(referral).not.toHaveProperty('case_code')
      expect(referral.simulated).toBe(true)
    }

    expect(await auditCount()).toBe(before + 1)
    const audit = await latestAudit()
    expect(audit.action).toBe('referrals.list')
    expect(audit.target).toBe('referrals')
    expect(audit.day).toBe('2026-12-02')
    expect(audit.admin_id).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('audits a detail read and returns no ciphertext', async () => {
    const cookie = await login()
    const before = await auditCount()

    const response = await app.request(`/admin/referrals/${SEED_REFERRAL}`, {
      headers: { cookie },
    })
    expect(response.status).toBe(200)
    const body = (await response.json()) as Record<string, unknown>
    expect(body).toHaveProperty('fields')
    expect(body).toHaveProperty('fields_shared')
    expect(body).not.toHaveProperty('payload_enc')
    expect(body).not.toHaveProperty('case_code')

    expect(await auditCount()).toBe(before + 1)
    const audit = await latestAudit()
    expect(audit.action).toBe('referral.read')
    expect(audit.target).toBe(SEED_REFERRAL)
  })

  it('writes a status event and an audit row for each accepted status', async () => {
    const cookie = await login()
    const beforeEvents = await db.count(
      'select count(*)::int as count from status_events where referral_id = $1',
      [SEED_REFERRAL],
    )
    let beforeAudit = await auditCount()

    for (const status of ['received', 'in_progress', 'referred', 'closed']) {
      beforeAudit = await auditCount()
      const response = await postJson(
        `/admin/referrals/${SEED_REFERRAL}/status`,
        { status },
        { cookie },
      )
      expect(response.status).toBe(200)
      const body = (await response.json()) as { status: string; referral: { status: string } }
      expect(body.status).toBe(status)
      expect(body.referral.status).toBe(status)
      expect(await auditCount()).toBe(beforeAudit + 1)
    }

    const afterEvents = await db.count(
      'select count(*)::int as count from status_events where referral_id = $1',
      [SEED_REFERRAL],
    )
    expect(afterEvents).toBe(beforeEvents + 4)

    const referral = await db.query<{ status: string; acknowledged_on: string | null }>(
      `select status, to_char(acknowledged_on, 'YYYY-MM-DD') as acknowledged_on
         from referrals where id = $1`,
      [SEED_REFERRAL],
    )
    expect(referral.rows[0].status).toBe('closed')
    expect(referral.rows[0].acknowledged_on).toBe('2026-12-02')

    const audit = await latestAudit()
    expect(audit.action).toBe('referral.status')
    expect(audit.target).toBe(SEED_REFERRAL)
    expect(audit.day).toBe('2026-12-02')
  })

  it('rejects an admin status outside the allowed set', async () => {
    const cookie = await login()
    const response = await postJson(
      `/admin/referrals/${SEED_REFERRAL}/status`,
      { status: 'withdrawn' },
      { cookie },
    )
    expect(response.status).toBe(400)
  })
})
