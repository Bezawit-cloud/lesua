import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import {
  parseVerifiedProviderFile,
  upsertVerifiedProviders,
  validateVerifiedProvider,
  type VerifiedProviderInput,
} from '../src/providers/verified.js'
import { createTestDb, type TestDb } from './helpers/pglite.js'

const CRISIS_ID = '77777777-7777-4777-8777-777777777777'
const NON_CRISIS_ID = '88888888-8888-4888-8888-888888888888'
const UNVERIFIED_ID = '99999999-9999-4999-8999-999999999999'

let db: TestDb

beforeEach(async () => {
  db = await createTestDb({ seed: true })
})

afterEach(async () => {
  await db.close()
})

function app() {
  return createApp({
    db,
    webDist: '/nonexistent',
    reportKey: Buffer.alloc(32, 21),
    rateLimit: false,
  })
}

describe('confirmed contact records', () => {
  it('refuses a phone without verified_how from a logged call', () => {
    expect(() =>
      validateVerifiedProvider(
        { name: 'Phone only', category: ['medical'], phone: '991' },
        0,
      ),
    ).toThrow(/phone.*verified_how/i)
  })

  it('refuses a confirmation date: only verified_how is stored', () => {
    expect(() =>
      validateVerifiedProvider(
        {
          name: 'Date given',
          category: ['legal'],
          phone: '7711',
          verified_on: '2026-12-02',
          verified_how: 'phone call',
        },
        0,
      ),
    ).toThrow(/confirmation dates are not stored/i)
  })

  it('accepts a confirmed short code with verified_how and no date', () => {
    const [entry] = parseVerifiedProviderFile([
      {
        name: 'Police emergency',
        category: ['emergency'],
        phone: '991',
        verified_how: 'phone call',
        crisis_card: true,
      },
    ])
    expect(entry.phone).toBe('991')
    expect(entry.verified_on).toBeNull()
    expect(entry.verified_how).toBe('phone call')
  })

  it('refuses a crisis-card entry without a phone', () => {
    expect(() =>
      parseVerifiedProviderFile([
        { name: 'Crisis no phone', category: ['medical'], crisis_card: true },
      ]),
    ).toThrow(/crisis-card.*phone/i)
  })

  it('refuses a crisis-card entry without verified_how', () => {
    expect(() =>
      parseVerifiedProviderFile([
        { name: 'Crisis unconfirmed', category: ['emergency'], phone: '907', crisis_card: true },
      ]),
    ).toThrow(/verified_how/i)
  })

  it('loads the shipped confirmed file with exactly the four confirmed numbers', async () => {
    const { readFile } = await import('node:fs/promises')
    const here = path.dirname(fileURLToPath(import.meta.url))
    const raw = JSON.parse(
      await readFile(path.join(here, '..', '..', '..', 'db', 'providers.verified.json'), 'utf8'),
    )
    const entries = parseVerifiedProviderFile(raw)
    const phones = entries.map((entry) => entry.phone).filter((p): p is string => p !== null)
    expect([...new Set(phones)].sort()).toEqual(['7711', '8797', '907', '991'])
    const crisis = entries.filter((entry) => entry.crisis_card).map((entry) => entry.phone)
    expect(crisis.sort()).toEqual(['7711', '907', '991'])
    expect(entries.every((entry) => entry.verified_on === null)).toBe(true)
  })

  it('accepts an entry without a phone and with no invented number', () => {
    const parsed = parseVerifiedProviderFile([
      {
        name: 'Unverified listing',
        category: ['social_support'],
        languages: ['am'],
      },
    ])
    expect(parsed).toHaveLength(1)
    expect(parsed[0].phone).toBeNull()
    expect(parsed[0].verified_on).toBeNull()
  })

  it('upserts an entry once and updates it on reload', async () => {
    const entry: VerifiedProviderInput = validateVerifiedProvider(
      {
        name: 'Reload Legal Aid',
        category: ['legal'],
        languages: ['am', 'en'],
        phone: '7711',
        verified_how: 'phone call, asked for the legal desk',
      },
      0,
    )

    expect(await upsertVerifiedProviders(db, [entry])).toBe(1)
    expect(await upsertVerifiedProviders(db, [entry])).toBe(1)
    expect(
      await db.count("select count(*)::int as count from providers where name = 'Reload Legal Aid'"),
    ).toBe(1)

    const row = await db.query<{ verified_on: string | null; phone: string }>(
      "select to_char(verified_on, 'YYYY-MM-DD') as verified_on, phone from providers where name = 'Reload Legal Aid'",
    )
    expect(row.rows[0].verified_on).toBeNull()
    expect(row.rows[0].phone).toBe('7711')
  })
})

describe('provider directory and crisis numbers', () => {
  async function seedCrisisRows() {
    await db.query(
      `insert into providers
         (id, name, category, description, services, languages, phone, website, hours,
          public_location, city, accepts_referrals, verified_on, verified_how,
          crisis_card, is_active)
       values
         ($1, 'Verified crisis line', array['medical'], '{}'::jsonb, array['helpline'],
          array['am'], '+251-000-000-0003', null, '24 hours', null, 'Addis Ababa',
          false, '2026-12-02'::date, 'phone call, asked for the GBV desk', true, true),
         ($2, 'Verified non-crisis', array['legal'], '{}'::jsonb, array['legal_aid'],
          array['am'], '+251-000-000-0004', null, null, null, 'Addis Ababa',
          false, '2026-12-02'::date, 'office visit', false, true),
         ($3, 'Unverified with a stray phone', array['medical'], '{}'::jsonb, array['clinic'],
          array['am'], '+251-000-000-0005', null, null, null, 'Addis Ababa',
          false, null, null, true, true)`,
      [CRISIS_ID, NON_CRISIS_ID, UNVERIFIED_ID],
    )
  }

  it('hides an unverified phone in the API response', async () => {
    await seedCrisisRows()
    const response = await app().request('/providers?category=medical')
    const body = (await response.json()) as {
      providers: Array<{ id: string; phone: string | null; verified: boolean }>
    }
    const unverified = body.providers.find((provider) => provider.id === UNVERIFIED_ID)
    expect(unverified).toBeDefined()
    expect(unverified?.verified).toBe(false)
    expect(unverified?.phone).toBeNull()
  })

  it('returns only verified crisis_card providers for the crisis card', async () => {
    await seedCrisisRows()
    const response = await app().request('/providers?crisis_card=1')
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      providers: Array<{ id: string; name: string; phone: string | null; crisis_card: boolean }>
    }

    expect(body.providers.map((provider) => provider.id)).toEqual([CRISIS_ID])
    expect(body.providers[0].phone).toBe('+251-000-000-0003')
    expect(body.providers[0].crisis_card).toBe(true)
    expect(body.providers.some((provider) => provider.name === 'Simulated Recipient (demo)')).toBe(
      false,
    )
  })

  it('returns nothing for the crisis card when no verified crisis provider exists', async () => {
    const response = await app().request('/providers?crisis_card=1')
    const body = (await response.json()) as { providers: unknown[] }
    expect(body.providers).toEqual([])
  })

  it('hides a shelter address but keeps the referral wording reachable', async () => {
    await db.query(
      `insert into providers
         (id, name, category, description, services, languages, phone, website, hours,
          public_location, city, accepts_referrals, verified_on, verified_how, is_active)
       values
         ('12121212-1212-4212-8212-121212121212', 'Shelter referral test', array['protection'],
          '{}'::jsonb, array['shelter_referral'], array['am'], null, null, null,
          'Secret address', 'Addis Ababa', false, null, null, true)`,
    )
    const response = await app().request('/providers?category=protection')
    const body = (await response.json()) as {
      providers: Array<{ name: string; public_location: string | null }>
    }
    const shelter = body.providers.find((provider) => provider.name === 'Shelter referral test')
    expect(shelter).toBeDefined()
    expect(shelter?.public_location).toBeNull()
  })

  it('rejects an invalid crisis_card value', async () => {
    const response = await app().request('/providers?crisis_card=yes')
    expect(response.status).toBe(400)
  })
})
