import type { Db } from '../db.js'

export const CATEGORIES = ['job', 'education', 'training', 'entrepreneurship'] as const
export const REMOTE_STATUSES = ['remote', 'on_site', 'hybrid'] as const
export const EXPERIENCE_LEVELS = ['none', 'entry', 'mid', 'senior'] as const
export const EMPLOYMENT_TYPES = [
  'full_time',
  'part_time',
  'freelance',
  'internship',
  'apprenticeship',
  'flexible',
  'self_employment',
] as const
export const EDUCATION_LEVELS = ['none', 'secondary', 'diploma', 'degree'] as const
export const FLAG_REASONS = [
  'asks_for_payment',
  'misleading',
  'expired',
  'suspicious_contact',
  'other',
] as const

export type OpportunityCategory = (typeof CATEGORIES)[number]
export type OpportunityFlagReason = (typeof FLAG_REASONS)[number]

export interface OpportunityFilters {
  category?: string
  q?: string
  location?: string
  remote?: string
  experience?: string
  employmentType?: string
  education?: string
}

export interface Opportunity {
  id: string
  category: OpportunityCategory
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
  compensation: string | null
  deadline: string | null
  apply_url: string
  source: string
  charges_fee: boolean
  requires_travel: boolean
  verified_on: string | null
  is_sample: boolean
}

interface OpportunityRow {
  id: string
  category: OpportunityCategory
  title: string
  organization: string | null
  description: string | null
  employment_type: string | null
  location: string | null
  remote_status: string | null
  experience_level: string | null
  education_required: string | null
  eligibility: string | null
  cost: string | null
  compensation: string | null
  deadline: string | null
  apply_url: string | null
  source: string | null
  charges_fee: boolean
  requires_travel: boolean
  verified_on: string | null
  is_sample: boolean
}

/**
 * Approved, unexpired listings that are not hidden by three open flags.
 * This is the only visibility rule the public browse side uses.
 */
const VISIBLE = `
  o.status = 'approved'
  and (o.deadline is null or o.deadline >= current_date)
  and (
    select count(*) from opportunity_flags f
     where f.opportunity_id = o.id and f.status = 'open'
  ) < 3
`

function language(value: string | undefined): 'am' | 'en' {
  return value === 'am' ? 'am' : 'en'
}

function selection(lang: 'am' | 'en'): string {
  const title = lang === 'am' ? 'title_am' : 'title_en'
  const organization = lang === 'am' ? 'organization_am' : 'organization_en'
  const description = lang === 'am' ? 'description_am' : 'description_en'
  const eligibility = lang === 'am' ? 'eligibility_am' : 'eligibility_en'
  const cost = lang === 'am' ? 'cost_am' : 'cost_en'
  const location = lang === 'am' ? 'location_am' : 'location_en'
  return `
    o.id, o.category,
    coalesce(nullif(o.${title}, ''), o.title) as title,
    coalesce(nullif(o.${organization}, ''), o.organization) as organization,
    coalesce(nullif(o.${description}, ''), o.description) as description,
    o.employment_type, coalesce(nullif(o.${location}, ''), o.location) as location,
    o.remote_status, o.experience_level, o.education_required,
    coalesce(nullif(o.${eligibility}, ''), o.eligibility) as eligibility,
    coalesce(nullif(o.${cost}, ''), o.cost) as cost,
    o.compensation,
    to_char(o.deadline, 'YYYY-MM-DD') as deadline,
    o.apply_url, o.source, o.charges_fee, o.requires_travel,
    to_char(o.verified_on, 'YYYY-MM-DD') as verified_on,
    o.is_sample
  `
}

function toOpportunity(row: OpportunityRow): Opportunity {
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    organization: row.organization ?? '',
    description: row.description ?? '',
    employment_type: row.employment_type,
    location: row.location ?? '',
    remote_status: row.remote_status ?? '',
    experience_level: row.experience_level ?? '',
    education_required: row.education_required ?? '',
    eligibility: row.eligibility ?? '',
    cost: row.cost ?? '',
    compensation: row.compensation,
    deadline: row.deadline,
    apply_url: row.apply_url ?? '',
    source: row.source ?? '',
    charges_fee: row.charges_fee,
    requires_travel: row.requires_travel,
    verified_on: row.verified_on,
    is_sample: row.is_sample,
  }
}

/**
 * Builds only the filters that are actually present. Callers validate the
 * enum values first, so every value here is a bound parameter.
 */
function filterClauses(filters: OpportunityFilters): { clauses: string[]; params: unknown[] } {
  const clauses: string[] = []
  const params: unknown[] = []

  const add = (sql: (index: number) => string, value: unknown) => {
    params.push(value)
    clauses.push(sql(params.length))
  }

  if (filters.category) add((i) => `o.category = $${i}`, filters.category)
  if (filters.remote) add((i) => `o.remote_status = $${i}`, filters.remote)
  if (filters.experience) add((i) => `o.experience_level = $${i}`, filters.experience)
  if (filters.employmentType) {
    add((i) => `o.employment_type = $${i}`, filters.employmentType)
  }
  if (filters.education) add((i) => `o.education_required = $${i}`, filters.education)

  if (filters.location) {
    add((i) => `coalesce(o.location, '') ilike $${i}`, `%${filters.location}%`)
  }
  if (filters.q) {
    const pattern = `%${filters.q}%`
    params.push(pattern)
    const i = params.length
    clauses.push(`(
      coalesce(o.title, '') ilike $${i}
      or coalesce(o.title_am, '') ilike $${i}
      or coalesce(o.title_en, '') ilike $${i}
      or coalesce(o.organization, '') ilike $${i}
      or coalesce(o.organization_am, '') ilike $${i}
      or coalesce(o.organization_en, '') ilike $${i}
      or coalesce(o.description, '') ilike $${i}
      or coalesce(o.description_am, '') ilike $${i}
      or coalesce(o.description_en, '') ilike $${i}
    )`)
  }

  return { clauses, params }
}

export async function listOpportunities(
  db: Db,
  lang: string | undefined,
  filters: OpportunityFilters = {},
): Promise<Opportunity[]> {
  const { clauses, params } = filterClauses(filters)
  const where = clauses.length > 0 ? `${VISIBLE} and ${clauses.join(' and ')}` : VISIBLE
  const result = await db.query<OpportunityRow>(
    `select ${selection(language(lang))}
       from opportunities o
      where ${where}
      order by o.deadline asc nulls last, o.title asc`,
    params,
  )
  return result.rows.map(toOpportunity)
}

export async function getOpportunity(
  db: Db,
  id: string,
  lang: string | undefined,
): Promise<Opportunity | null> {
  const result = await db.query<OpportunityRow>(
    `select ${selection(language(lang))}
       from opportunities o
      where o.id = $1 and ${VISIBLE}`,
    [id],
  )
  return result.rows[0] ? toOpportunity(result.rows[0]) : null
}

export type FlagResult =
  | { ok: true; hidden: boolean }
  | { ok: false; error: 'invalid_reason' | 'not_found' }

export function isFlagReason(value: string): value is OpportunityFlagReason {
  return (FLAG_REASONS as readonly string[]).includes(value)
}

export async function flagOpportunity(
  db: Db,
  id: string,
  reason: string,
): Promise<FlagResult> {
  if (!isFlagReason(reason)) return { ok: false, error: 'invalid_reason' }

  const listing = await db.query(
    `select 1 from opportunities o where o.id = $1 and ${VISIBLE} limit 1`,
    [id],
  )
  if (listing.rows.length === 0) return { ok: false, error: 'not_found' }

  // No reporter identity is stored, by design. Each call is one open flag.
  await db.query(
    `insert into opportunity_flags (opportunity_id, reason, status)
     values ($1, $2, 'open')`,
    [id, reason],
  )

  const count = await db.query<{ count: number }>(
    `select count(*)::int as count from opportunity_flags
      where opportunity_id = $1 and status = 'open'`,
    [id],
  )
  return { ok: true, hidden: Number(count.rows[0]?.count ?? 0) >= 3 }
}
