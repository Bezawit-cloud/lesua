import type { Need, SubmitPayload } from './reportFlow'
import type { Language } from '../i18n'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: Record<string, unknown> | null,
  ) {
    super(`request failed with ${status}`)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...init,
    headers: {
      accept: 'application/json',
      ...(init.body ? { 'content-type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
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

export interface Provider {
  id: string
  name: string
  category: string[]
  services: string[]
  languages: string[]
  accepts_referrals: boolean
  description?: Record<string, string>
  description_text?: string | null
  phone: string | null
  website: string | null
  hours: string | null
  public_location: string | null
  city: string | null
  crisis_card?: boolean
  verified?: boolean
  verified_on?: string | null
  verified_how?: string | null
}

/** The simulated recipient's display name is stable seed data, not an id. */
export const SIMULATED_RECIPIENT_NAME = 'Simulated Recipient (demo)'

export async function fetchProviders(): Promise<Provider[]> {
  const body = await request<{ providers?: Provider[] }>('/providers')
  return Array.isArray(body.providers) ? body.providers : []
}

/** The Find Support directory. The API still returns unverified rows; the UI
 * hides their numbers and removes the simulated recipient. */
export async function fetchDirectoryProviders(language: Language): Promise<Provider[]> {
  const body = await request<{ providers?: Provider[] }>(
    `/providers?lang=${encodeURIComponent(language)}`,
  )
  return Array.isArray(body.providers) ? body.providers : []
}

/** Verified crisis-card providers only, as enforced by the API. */
export async function fetchCrisisProviders(language: Language): Promise<Provider[]> {
  const body = await request<{ providers?: Provider[] }>(
    `/providers?crisis_card=1&lang=${encodeURIComponent(language)}`,
  )
  return Array.isArray(body.providers) ? body.providers : []
}

/**
 * Pick the simulated recipient from the /providers response. The frontend
 * never hard-codes a provider id.
 */
export function selectRecipient(providers: Provider[]): Provider | null {
  const accepting = providers.filter((provider) => provider.accepts_referrals)
  const simulated = accepting.find(
    (provider) =>
      provider.name.trim().toLowerCase() === SIMULATED_RECIPIENT_NAME.toLowerCase(),
  )
  return simulated ?? accepting[0] ?? null
}

export async function submitReport(
  payload: SubmitPayload,
): Promise<{ case_code: string }> {
  return request<{ case_code: string }>('/reports/submit', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export interface StatusEvent {
  status: string
  note: string | null
  created_on: string
}

export interface StatusReferral {
  id: string
  seq: number
  need: Need | string
  status: string
  channel: string
  fields_shared: string[]
  created_on: string
  acknowledged_on: string | null
  destination: {
    id: string
    name: string
    phone: string | null
    website: string | null
    hours: string | null
    public_location: string | null
    city: string | null
  }
  events: StatusEvent[]
}

export interface StatusResult {
  case_code: string
  withdrawable: boolean
  recipient_has_received: boolean
  referrals: StatusReferral[]
}

export async function fetchStatus(caseCode: string, pin: string): Promise<StatusResult> {
  return request<StatusResult>('/reports/status', {
    method: 'POST',
    body: JSON.stringify({ case_code: caseCode, pin }),
  })
}

export interface WithdrawRecipient {
  referral_id: string
  need: string
  status: string
  provider: {
    id: string
    name: string
    phone: string | null
    website: string | null
    hours: string | null
    public_location: string | null
  }
}

export interface WithdrawRefusal {
  error: string
  message: string
  recipients: WithdrawRecipient[]
}

export async function withdrawReport(
  caseCode: string,
  pin: string,
): Promise<{ withdrawn: boolean; case_code: string; message: string }> {
  return request('/reports/withdraw', {
    method: 'POST',
    body: JSON.stringify({ case_code: caseCode, pin }),
  })
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  return request<T>(path, init)
}

/**
 * Recover the case code with the personal recovery word. The response is
 * generic either way: it never reveals whether a request exists.
 */
export async function recoverRequest(
  recoveryWord: string,
): Promise<{ found: boolean; case_code?: string; status?: StatusResult }> {
  return request('/reports/recover', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ recovery_word: recoveryWord.trim().toLowerCase() }),
  })
}
