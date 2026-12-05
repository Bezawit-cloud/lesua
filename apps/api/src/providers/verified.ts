import { randomUUID } from 'node:crypto'
import type { Db } from '../db.js'

/** Categories shown in Find Support. `police_info` is not a directory tile. */
export const DIRECTORY_CATEGORIES = [
  'emergency',
  'medical',
  'psychosocial',
  'legal',
  'protection',
  'women_organizations',
  'social_support',
] as const

export type DirectoryCategory = (typeof DIRECTORY_CATEGORIES)[number]

const CATEGORY_SET = new Set<string>(DIRECTORY_CATEGORIES)
const LANGUAGE_SET = new Set(['am', 'en', 'om', 'ti'])

export interface VerifiedProviderInput {
  id?: string
  name: string
  category: DirectoryCategory[]
  description?: Record<string, string>
  services?: string[]
  languages?: string[]
  phone: string | null
  website: string | null
  hours: string | null
  public_location: string | null
  city: string | null
  accepts_referrals: boolean
  verified_on: string | null
  verified_how: string | null
  crisis_card: boolean
  is_active: boolean
}

export class ProviderFileError extends Error {
  constructor(
    readonly index: number,
    readonly field: string,
    message: string,
  ) {
    super(`entry ${index + 1} (${field}): ${message}`)
    this.name = 'ProviderFileError'
  }
}

function fail(index: number, field: string, message: string): never {
  throw new ProviderFileError(index, field, message)
}

function optionalString(
  raw: Record<string, unknown>,
  key: string,
  index: number,
): string | null {
  const value = raw[key]
  if (value === undefined || value === null) return null
  if (typeof value !== 'string') fail(index, key, 'must be a string or null')
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

function stringArray(raw: Record<string, unknown>, key: string, index: number): string[] {
  const value = raw[key]
  if (value === undefined || value === null) return []
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    fail(index, key, 'must be an array of strings')
  }
  return [...new Set((value as string[]).map((item) => item.trim()).filter(Boolean))]
}

function isoDate(value: string | null, index: number): string | null {
  if (value === null) return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    fail(index, 'verified_on', 'must be an ISO date (YYYY-MM-DD)')
  }
  const date = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    fail(index, 'verified_on', 'is not a real calendar date')
  }
  return value
}

/**
 * Validate one entry from db/providers.verified.json.
 *
 * RULE: an entry with a phone must carry verified_how from the logged call.
 * No confirmation date is stored. A crisis-card entry must have a phone and
 * verified_how as well.
 */
export function validateVerifiedProvider(raw: unknown, index: number): VerifiedProviderInput {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    fail(index, 'entry', 'must be an object')
  }
  const entry = raw as Record<string, unknown>

  const name = typeof entry.name === 'string' ? entry.name.trim() : ''
  if (name === '') fail(index, 'name', 'is required')

  const category = stringArray(entry, 'category', index)
  if (category.length === 0) fail(index, 'category', 'choose at least one category')
  for (const value of category) {
    if (!CATEGORY_SET.has(value)) {
      fail(index, 'category', `"${value}" is not a Find Support category`)
    }
  }

  const languages = stringArray(entry, 'languages', index)
  for (const value of languages) {
    if (!LANGUAGE_SET.has(value)) fail(index, 'languages', `"${value}" is not am, en, om or ti`)
  }

  const phone = optionalString(entry, 'phone', index)
  const verifiedOn = isoDate(optionalString(entry, 'verified_on', index), index)
  const verifiedHow = optionalString(entry, 'verified_how', index)
  const crisisCard = entry.crisis_card === true

  const hasPhone = phone !== null
  if (hasPhone && verifiedHow === null) {
    fail(index, 'phone', 'a phone number requires verified_how from a logged call')
  }
  if (verifiedOn !== null) {
    fail(index, 'verified_on', 'confirmation dates are not stored; use verified_how only')
  }

  if (crisisCard) {
    if (!hasPhone) fail(index, 'crisis_card', 'a crisis-card entry needs a phone number')
    if (verifiedHow === null) {
      fail(index, 'crisis_card', 'a crisis-card entry needs verified_how from a logged call')
    }
  }

  const descriptionValue = entry.description
  let description: Record<string, string> = {}
  if (descriptionValue !== undefined && descriptionValue !== null) {
    if (typeof descriptionValue !== 'object' || Array.isArray(descriptionValue)) {
      fail(index, 'description', 'must be an object keyed by am, en, om and ti')
    }
    for (const [key, value] of Object.entries(descriptionValue as Record<string, unknown>)) {
      if (!LANGUAGE_SET.has(key)) fail(index, 'description', `unknown language "${key}"`)
      if (typeof value !== 'string') fail(index, 'description', `"${key}" must be a string`)
    }
    description = descriptionValue as Record<string, string>
  }

  const id = optionalString(entry, 'id', index)
  if (id !== null && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    fail(index, 'id', 'must be a UUID when provided')
  }

  return {
    ...(id !== null ? { id } : {}),
    name,
    category: category as DirectoryCategory[],
    description,
    services: stringArray(entry, 'services', index),
    languages,
    phone,
    website: optionalString(entry, 'website', index),
    hours: optionalString(entry, 'hours', index),
    public_location: optionalString(entry, 'public_location', index),
    city: optionalString(entry, 'city', index),
    accepts_referrals: entry.accepts_referrals === true,
    verified_on: verifiedOn,
    verified_how: verifiedHow,
    crisis_card: crisisCard,
    is_active: entry.is_active !== false,
  }
}

export function parseVerifiedProviderFile(raw: unknown): VerifiedProviderInput[] {
  if (!Array.isArray(raw)) {
    throw new Error('db/providers.verified.json must contain a JSON array')
  }
  return raw.map((entry, index) => validateVerifiedProvider(entry, index))
}

/** Create or update providers by id, falling back to a case-insensitive name match. */
export async function upsertVerifiedProviders(
  db: Db,
  entries: VerifiedProviderInput[],
): Promise<number> {
  return db.transaction(async (tx) => {
    let applied = 0
    for (const entry of entries) {
      let id = entry.id
      if (!id) {
        const existing = await tx.query<{ id: string }>(
          'select id from providers where lower(name) = lower($1) limit 1',
          [entry.name],
        )
        id = existing.rows[0]?.id ?? randomUUID()
      }

      await tx.query(
        `insert into providers
           (id, name, category, description, services, languages, phone, website, hours,
            public_location, city, accepts_referrals, verified_on, verified_how,
            crisis_card, is_active)
         values
           ($1, $2, $3::text[], $4::jsonb, $5::text[], $6::text[], $7, $8, $9,
            $10, $11, $12, $13::date, $14, $15, $16)
         on conflict (id) do update set
           name = excluded.name,
           category = excluded.category,
           description = excluded.description,
           services = excluded.services,
           languages = excluded.languages,
           phone = excluded.phone,
           website = excluded.website,
           hours = excluded.hours,
           public_location = excluded.public_location,
           city = excluded.city,
           accepts_referrals = excluded.accepts_referrals,
           verified_on = excluded.verified_on,
           verified_how = excluded.verified_how,
           crisis_card = excluded.crisis_card,
           is_active = excluded.is_active`,
        [
          id,
          entry.name,
          entry.category,
          JSON.stringify(entry.description ?? {}),
          entry.services ?? [],
          entry.languages ?? [],
          entry.phone,
          entry.website,
          entry.hours,
          entry.public_location,
          entry.city,
          entry.accepts_referrals,
          entry.verified_on,
          entry.verified_how,
          entry.crisis_card,
          entry.is_active,
        ],
      )
      applied += 1
    }
    return applied
  })
}
