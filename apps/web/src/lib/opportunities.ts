import type { Language } from '../i18n'
import { ApiError } from './reportApi'
import { KEYS, readJson, writeJson } from './storage'

export type OpportunityCategory = 'job' | 'education' | 'training' | 'entrepreneurship'
export type OpportunityFlagReason =
  | 'asks_for_payment'
  | 'misleading'
  | 'expired'
  | 'suspicious_contact'
  | 'other'

export const FLAG_REASONS: ReadonlyArray<{ key: OpportunityFlagReason; label: string }> = [
  { key: 'asks_for_payment', label: 'opportunities.reasonPayment' },
  { key: 'misleading', label: 'opportunities.reasonMisleading' },
  { key: 'expired', label: 'opportunities.reasonExpired' },
  { key: 'suspicious_contact', label: 'opportunities.reasonContact' },
  { key: 'other', label: 'opportunities.reasonOther' },
]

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

export interface OpportunityFilters {
  category?: string
  q?: string
  location?: string
  remote?: string
  experience?: string
  employmentType?: string
  education?: string
}

export interface OpportunitySubmissionInput {
  title: string
  organization: string
  category: OpportunityCategory
  description: string
  apply_url: string
  deadline: string
  location: string
  extra_info: string
}

export interface SubmissionStatus {
  id: string
  status: string
  reject_reason: string | null
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(path, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
  })
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }
  if (!response.ok) {
    throw new ApiError(
      response.status,
      typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : null,
    )
  }
  return body as T
}

export async function fetchOpportunities(
  language: Language,
  filters: OpportunityFilters = {},
): Promise<Opportunity[]> {
  const params = new URLSearchParams({ lang: language })
  const queryKeys: Record<keyof OpportunityFilters, string> = {
    category: 'category',
    q: 'q',
    location: 'location',
    remote: 'remote',
    experience: 'experience',
    employmentType: 'employment_type',
    education: 'education',
  }
  for (const [key, value] of Object.entries(filters) as Array<
    [keyof OpportunityFilters, string | undefined]
  >) {
    if (typeof value === 'string' && value.trim() !== '') {
      params.set(queryKeys[key], value.trim())
    }
  }
  const body = await getJson<{ opportunities?: Opportunity[] }>(
    `/opportunities?${params.toString()}`,
  )
  return Array.isArray(body.opportunities) ? body.opportunities : []
}

export async function fetchOpportunity(
  id: string,
  language: Language,
): Promise<Opportunity | null> {
  const body = await getJson<{ opportunity?: Opportunity | null }>(
    `/opportunities/${encodeURIComponent(id)}?lang=${encodeURIComponent(language)}`,
  )
  return body.opportunity ?? null
}

export async function flagOpportunity(
  opportunityId: string,
  reason: OpportunityFlagReason,
): Promise<void> {
  const response = await fetch('/opportunities/flag', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ opportunity_id: opportunityId, reason }),
  })
  if (!response.ok) {
    let body: unknown = null
    try {
      body = await response.json()
    } catch {
      body = null
    }
    throw new ApiError(
      response.status,
      typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : null,
    )
  }
}

export async function createOpportunitySubmission(
  input: OpportunitySubmissionInput,
  language: Language,
): Promise<string> {
  const response = await fetch('/opportunity-submissions', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ ...input, language }),
  })
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }
  if (!response.ok) {
    throw new ApiError(
      response.status,
      typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : null,
    )
  }
  const id = (body as { id?: unknown } | null)?.id
  return typeof id === 'string' ? id : ''
}

export async function fetchSubmissionStatuses(ids: string[]): Promise<SubmissionStatus[]> {
  if (ids.length === 0) return []
  const body = await getJson<{ submissions?: SubmissionStatus[] }>(
    `/opportunity-submissions/status?ids=${encodeURIComponent(ids.join(','))}`,
  )
  return Array.isArray(body.submissions) ? body.submissions : []
}

/** The device keeps only submission ids, never an account or a server identity. */
export function readSubmissionIds(): string[] {
  const value = readJson<unknown>(window.localStorage, KEYS.opportunitySubmissions)
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((item): item is string => typeof item === 'string'))]
}

export function addSubmissionId(id: string): void {
  writeJson(window.localStorage, KEYS.opportunitySubmissions, [...readSubmissionIds(), id])
}

/** Saved listings live on this device only. Clear my session wipes them. */
export function readSavedOpportunityIds(): string[] {
  const value = readJson<unknown>(window.localStorage, KEYS.opportunitySaved)
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((item): item is string => typeof item === 'string'))]
}

export function isOpportunitySaved(id: string): boolean {
  return readSavedOpportunityIds().includes(id)
}

export function saveOpportunity(id: string): void {
  writeJson(window.localStorage, KEYS.opportunitySaved, [
    ...readSavedOpportunityIds().filter((item) => item !== id),
    id,
  ])
}

export function unsaveOpportunity(id: string): void {
  writeJson(
    window.localStorage,
    KEYS.opportunitySaved,
    readSavedOpportunityIds().filter((item) => item !== id),
  )
}

/** Returns the new saved state. */
export function toggleOpportunitySaved(id: string): boolean {
  if (isOpportunitySaved(id)) {
    unsaveOpportunity(id)
    return false
  }
  saveOpportunity(id)
  return true
}
