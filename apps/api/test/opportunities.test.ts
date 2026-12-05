import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Hono } from 'hono'
import { createApp } from '../src/app.js'
import { extractPhoneCandidates } from '../src/assistant/guard.js'
import { createTestDb, type TestDb } from './helpers/pglite.js'

const REPORT_KEY = Buffer.alloc(32, 61)
const EXPIRED_ID = 'c1000000-0000-4000-8000-000000000006'
const FEE_ID = 'c1000000-0000-4000-8000-000000000009'
const REMOTE_ID = 'c1000000-0000-4000-8000-000000000003'
const PART_TIME_ID = 'c1000000-0000-4000-8000-000000000002'
const FINAL_ID = 'c1000000-0000-4000-8000-000000000012'

interface Opportunity {
  id: string
  category: string
  title: string
  organization: string
  description: string
  employment_type: string | null
  location: string
  remote_status: string
  experience_level: string
  education_required: string
  eligibility: string
  cost: string
  deadline: string | null
  apply_url: string
  source: string
  charges_fee: boolean
  requires_travel: boolean
  verified_on: string | null
  is_sample: boolean
}

let db: TestDb
let app: Hono

function createOpportunityApp(database: TestDb, rateLimit: false | { limit: number } = false): Hono {
  return createApp({
    db: database,
    webDist: '/nonexistent',
    reportKey: REPORT_KEY,
    pinHashRounds: 4,
    rateLimit:
      rateLimit === false
        ? false
        : { limit: rateLimit.limit, windowMs: 60_000, now: () => new Date('2026-12-03T12:00:00Z') },
  })
}

async function list(query = ''): Promise<Opportunity[]> {
  const response = await app.request(`/opportunities?lang=en${query}`)
  expect(response.status).toBe(200)
  const body = (await response.json()) as { opportunities: Opportunity[] }
  return body.opportunities
}

beforeAll(async () => {
  db = await createTestDb({ seed: true })
  app = createOpportunityApp(db)
})

afterAll(async () => {
  await db.close()
})

describe('Her Opportunities browse API', () => {
  it('returns eleven visible sample listings and hides the expired one', async () => {
    const opportunities = await list()
    expect(opportunities).toHaveLength(11)
    expect(opportunities.some((item) => item.id === EXPIRED_ID)).toBe(false)
    expect(opportunities.some((item) => item.title === 'Sample Receptionist')).toBe(false)
    expect(opportunities.every((item) => item.is_sample)).toBe(true)
    expect(opportunities.every((item) => item.apply_url === '')).toBe(true)
    expect(opportunities.every((item) => item.verified_on === null)).toBe(true)
    expect(opportunities.every((item) => item.organization === 'Sample Organization')).toBe(true)
    expect(opportunities.filter((item) => item.charges_fee)).toHaveLength(1)

    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const closingSoon = opportunities.filter((item) => {
      if (!item.deadline) return false
      const days = Math.round(
        (new Date(`${item.deadline}T00:00:00`).getTime() - today.getTime()) / 86_400_000,
      )
      return days >= 0 && days <= 7
    })
    expect(closingSoon.length).toBeGreaterThanOrEqual(1)
  })

  it('returns Amharic text when asked', async () => {
    const response = await app.request('/opportunities?lang=am')
    const body = (await response.json()) as { opportunities: Opportunity[] }
    expect(body.opportunities).toHaveLength(11)
    expect(body.opportunities.some((item) => item.title.includes('የናሙና'))).toBe(true)
    expect(body.opportunities.every((item) => item.organization === 'የናሙና ድርጅት')).toBe(true)
  })

  it('filters by category, employment type, workplace, experience and education', async () => {
    const jobs = await list('&category=job')
    expect(jobs).toHaveLength(5)
    expect(jobs.every((item) => item.category === 'job')).toBe(true)

    const education = await list('&category=education')
    expect(education).toHaveLength(2)

    const training = await list('&category=training')
    expect(training).toHaveLength(2)

    const entrepreneurship = await list('&category=entrepreneurship')
    expect(entrepreneurship).toHaveLength(2)

    const partTime = await list('&employment_type=part_time')
    expect(partTime).toHaveLength(1)
    expect(partTime[0].id).toBe(PART_TIME_ID)

    const remote = await list('&remote=remote')
    expect(remote).toHaveLength(2)
    expect(remote.some((item) => item.id === REMOTE_ID)).toBe(true)
    expect(remote.every((item) => item.remote_status === 'remote')).toBe(true)

    const hybrid = await list('&remote=hybrid')
    expect(hybrid).toHaveLength(1)
    expect(hybrid[0].remote_status).toBe('hybrid')

    const noDegree = await list('&education=none')
    expect(noDegree.length).toBeGreaterThanOrEqual(5)
    expect(noDegree.every((item) => item.education_required === 'none')).toBe(true)

    const entry = await list('&experience=entry')
    expect(entry.length).toBeGreaterThan(0)
    expect(entry.every((item) => item.experience_level === 'entry')).toBe(true)
  })

  it('searches keyword and location and combines filters', async () => {
    const search = await list('&q=tailoring')
    expect(search).toHaveLength(1)
    expect(search[0].category).toBe('job')

    const location = await list('&location=Sample')
    expect(location).toHaveLength(11)

    const combined = await list('&category=job&remote=on_site&education=none')
    expect(combined.length).toBeGreaterThanOrEqual(1)
    expect(
      combined.every(
        (item) =>
          item.category === 'job' &&
          item.remote_status === 'on_site' &&
          item.education_required === 'none',
      ),
    ).toBe(true)

    const noMatch = await list('&q=zzzz-no-match')
    expect(noMatch).toHaveLength(0)
  })

  it('returns a detail with eligibility, cost, deadline and the fee flag', async () => {
    const response = await app.request(`/opportunities/${FEE_ID}?lang=en`)
    expect(response.status).toBe(200)
    const body = (await response.json()) as { opportunity: Opportunity }
    expect(body.opportunity.title).toBe('Sample Digital Skills Course')
    expect(body.opportunity.charges_fee).toBe(true)
    expect(body.opportunity.cost).toBe('A small materials fee')
    expect(body.opportunity.eligibility.length).toBeGreaterThan(0)
    expect(body.opportunity.deadline).toMatch(/^\d{4}-\d{2}-\d{2}$/)

    const expired = await app.request(`/opportunities/${EXPIRED_ID}?lang=en`)
    expect(expired.status).toBe(404)

    const missing = await app.request('/opportunities/not-a-uuid')
    expect(missing.status).toBe(404)
  })

  it('never returns partner names, URLs or phone-like numbers', async () => {
    const opportunities = await list()
    const text = JSON.stringify(opportunities)
    for (const partner of [
      'Ministry of Labour',
      'MiNT',
      'Enat Bank',
      'ALX Ethiopia',
      'UN Women',
      'GIZ',
    ]) {
      expect(text).not.toContain(partner)
    }
    for (const item of opportunities) {
      const combined = `${item.title} ${item.organization} ${item.description} ${item.eligibility} ${item.cost}`
      expect(combined).not.toMatch(/https?:\/\/|www\./i)
      expect(extractPhoneCandidates(combined)).toEqual([])
    }
  })

  it('rejects invalid filters and languages and exposes no write routes', async () => {
    expect((await app.request('/opportunities?category=teaching')).status).toBe(400)
    expect((await app.request('/opportunities?remote=moon')).status).toBe(400)
    expect((await app.request('/opportunities?education=phd')).status).toBe(400)
    expect((await app.request('/opportunities?employment_type=volunteer')).status).toBe(400)
    expect((await app.request('/opportunities?lang=fr')).status).toBe(400)

    expect([404, 405]).toContain((await app.request('/opportunities', { method: 'POST' })).status)
    expect([404, 405]).toContain(
      (await app.request(`/opportunities/${FEE_ID}`, { method: 'DELETE' })).status,
    )
  })

  it('validates a flag request', async () => {
    const send = (body: unknown) =>
      app.request('/opportunities/flag', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })

    expect((await send({ opportunity_id: FEE_ID, reason: 'not-a-reason' })).status).toBe(400)
    expect((await send({ opportunity_id: 'missing', reason: 'other' })).status).toBe(400)
    expect(
      (await send({ opportunity_id: 'e1000000-0000-4000-8000-000000000047', reason: 'other' }))
        .status,
    ).toBe(404)
  })
})

describe('Her Opportunities flags', () => {
  it('hides a listing after three open flags', async () => {
    const flagDb = await createTestDb({ seed: true })
    const flagApp = createOpportunityApp(flagDb)
    try {
      const post = (reason: string) =>
        flagApp.request('/opportunities/flag', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ opportunity_id: FINAL_ID, reason }),
        })

      expect((await post('misleading')).status).toBe(201)
      expect((await post('asks_for_payment')).status).toBe(201)

      const before = (await (await flagApp.request('/opportunities?lang=en')).json()) as {
        opportunities: Opportunity[]
      }
      expect(before.opportunities.some((item) => item.id === FINAL_ID)).toBe(true)

      expect((await post('suspicious_contact')).status).toBe(201)

      const after = (await (await flagApp.request('/opportunities?lang=en')).json()) as {
        opportunities: Opportunity[]
      }
      expect(after.opportunities.some((item) => item.id === FINAL_ID)).toBe(false)
      expect((await flagApp.request(`/opportunities/${FINAL_ID}?lang=en`)).status).toBe(404)
    } finally {
      await flagDb.close()
    }
  })

  it('validates a flag and rate limits the flag route', async () => {
    const flagDb = await createTestDb({ seed: true })
    const flagApp = createOpportunityApp(flagDb, { limit: 2 })
    try {
      const send = (body: unknown) =>
        flagApp.request('/opportunities/flag', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        })

      expect((await send({ opportunity_id: FEE_ID, reason: 'other' })).status).toBe(201)
      expect((await send({ opportunity_id: FEE_ID, reason: 'misleading' })).status).toBe(201)
      expect((await send({ opportunity_id: FEE_ID, reason: 'expired' })).status).toBe(429)
    } finally {
      await flagDb.close()
    }
  })
})
