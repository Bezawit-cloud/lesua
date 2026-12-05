import { normalizePin } from './crypto.js'

export type Language = 'am' | 'en' | 'om' | 'ti'
export type Need =
  | 'medical'
  | 'psychosocial'
  | 'legal'
  | 'protection'
  | 'police_info'
  | 'information'
export type Channel = 'telegram' | 'ussd'

export interface DestinationInput {
  destination_id: string
  need: Need
  fields: Record<string, string>
  consent: {
    fields_consented: string[]
    consent_text_version: string
  }
}

export interface SubmitInput {
  pathway: 'support_request'
  age_group: string
  language: Language
  pin: string
  recovery_word: string | null
  channel: Channel
  destinations: DestinationInput[]
}

export type ValidationFailure = {
  ok: false
  status: 400 | 403 | 413
  error: string
  message: string
  stop_code?: string
}

export type ValidationResult = { ok: true; value: SubmitInput } | ValidationFailure

const NEEDS = new Set<Need>([
  'medical',
  'psychosocial',
  'legal',
  'protection',
  'police_info',
  'information',
])
const LANGUAGES = new Set<Language>(['am', 'en', 'om', 'ti'])
const CHANNELS = new Set<Channel>(['telegram', 'ussd'])
const AGE_GROUPS = new Set(['18-24', '25-34', '35-44', '45-54', '55+', '18+', 'adult'])
const UNDER_18_LABELS = new Set([
  'under_18',
  'under-18',
  '<18',
  'u18',
  'child',
  'minor',
  '0-12',
  '0-17',
  '12-17',
  '13-17',
  '14-17',
  '15-17',
  '16-17',
])
const FIELD_NAME = /^[a-z][a-z0-9_]{0,63}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_DESTINATIONS = 10
const MAX_FIELDS = 20
const MAX_FIELD_LENGTH = 2000
const MAX_CONSENT_TEXT_VERSION = 64

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function fail(
  status: 400 | 403 | 413,
  error: string,
  message: string,
  stopCode?: string,
): ValidationFailure {
  return stopCode
    ? { ok: false, status, error, message, stop_code: stopCode }
    : { ok: false, status, error, message }
}

function classifyAge(value: unknown): 'under_18' | 'adult' | 'invalid' {
  if (typeof value !== 'string') return 'invalid'
  const compact = value.trim().toLowerCase().replace(/\s+/g, '')
  if (compact.length === 0) return 'invalid'
  if (UNDER_18_LABELS.has(compact)) return 'under_18'
  if (/under|child|minor/.test(compact)) return 'under_18'

  const single = compact.match(/^(\d{1,3})$/)
  if (single) {
    const age = Number(single[1])
    if (age < 18) return 'under_18'
    return age <= 120 ? 'adult' : 'invalid'
  }

  const range = compact.match(/^(\d{1,3})[-–—](\d{1,3})$/)
  if (range) {
    if (Number(range[2]) < 18) return 'under_18'
    return 'adult'
  }

  return AGE_GROUPS.has(compact) ? 'adult' : 'invalid'
}

function sameStrings(left: string[], right: string[]): boolean {
  if (left.length !== right.length) return false
  const a = [...left].sort()
  const b = [...right].sort()
  return a.every((value, index) => value === b[index])
}

export function validateSubmitBody(body: unknown): ValidationResult {
  if (!isRecord(body)) {
    return fail(400, 'invalid_body', 'The request body must be a JSON object.')
  }

  if (body.pathway !== 'support_request') {
    return fail(
      400,
      'pathway_not_supported',
      'Only a confidential support request is available in this demo. An incident report is on the roadmap and is not collected.',
    )
  }

  const age = classifyAge(body.age_group)
  if (age === 'under_18') {
    return fail(
      403,
      'under_18',
      'This service is for adults. A professionally reviewed child pathway is on our roadmap. Nothing was stored.',
      'UNDER_18_STOP',
    )
  }
  if (age === 'invalid') {
    return fail(400, 'invalid_age_group', 'Choose a valid age group.')
  }
  if (typeof body.age_group !== 'string') {
    return fail(400, 'invalid_age_group', 'Choose a valid age group.')
  }

  if (typeof body.language !== 'string' || !LANGUAGES.has(body.language as Language)) {
    return fail(400, 'invalid_language', 'Choose one of the supported languages.')
  }

  const pin = normalizePin(body.pin)
  if (!pin) {
    return fail(400, 'invalid_pin', 'The PIN must be 4 to 6 digits.')
  }

  // The optional recovery word. Only a hash of it is stored.
  let recoveryWord: string | null = null
  if (body.recovery_word !== undefined && body.recovery_word !== null) {
    if (typeof body.recovery_word !== 'string') {
      return fail(400, 'invalid_recovery_word', 'The recovery word must be text.')
    }
    recoveryWord = body.recovery_word.trim().toLowerCase()
    if (recoveryWord !== '' && (recoveryWord.length < 3 || recoveryWord.length > 64)) {
      return fail(400, 'invalid_recovery_word', 'The recovery word must be 3 to 64 characters.')
    }
    if (recoveryWord === '') recoveryWord = null
  }

  const channel = body.channel === undefined ? 'telegram' : body.channel
  if (typeof channel !== 'string' || !CHANNELS.has(channel as Channel)) {
    return fail(400, 'invalid_channel', 'The channel must be telegram or ussd.')
  }

  if (!Array.isArray(body.destinations) || body.destinations.length === 0) {
    return fail(400, 'no_destinations', 'Choose at least one support destination.')
  }
  if (body.destinations.length > MAX_DESTINATIONS) {
    return fail(413, 'too_many_destinations', `Choose at most ${MAX_DESTINATIONS} destinations.`)
  }

  const seen = new Set<string>()
  const destinations: DestinationInput[] = []

  for (const rawDestination of body.destinations) {
    if (!isRecord(rawDestination)) {
      return fail(400, 'invalid_destination', 'Each destination must be an object.')
    }

    const destinationId = rawDestination.destination_id
    if (typeof destinationId !== 'string' || !UUID.test(destinationId)) {
      return fail(400, 'invalid_destination_id', 'Each destination needs a valid id.')
    }
    const canonicalDestination = destinationId.toLowerCase()

    const need = rawDestination.need
    if (typeof need !== 'string' || !NEEDS.has(need as Need)) {
      return fail(400, 'invalid_need', 'Choose a supported type of support.')
    }

    // One referral per need. The same recipient may receive several referrals
    // (for example medical and legal), but the same destination/need pair is
    // never accepted twice in one request.
    const pair = `${canonicalDestination}:${need}`
    if (seen.has(pair)) {
      return fail(400, 'duplicate_destination', 'Choose each type of support only once.')
    }
    seen.add(pair)

    const fields = rawDestination.fields
    if (!isRecord(fields)) {
      return fail(400, 'invalid_fields', 'The fields must be an object.')
    }
    const keys = Object.keys(fields)
    if (keys.length === 0) {
      return fail(400, 'no_fields', 'Choose at least one field to share with this destination.')
    }
    if (keys.length > MAX_FIELDS) {
      return fail(413, 'too_many_fields', `Share at most ${MAX_FIELDS} fields per destination.`)
    }

    const cleanFields: Record<string, string> = {}
    for (const key of keys) {
      if (!FIELD_NAME.test(key)) {
        return fail(400, 'invalid_field_name', 'A shared field has an unsupported name.')
      }
      const value = fields[key]
      if (typeof value !== 'string') {
        return fail(400, 'invalid_field_value', 'Shared field values must be text.')
      }
      if (value.length > MAX_FIELD_LENGTH) {
        return fail(413, 'field_too_long', 'A shared field is too long.')
      }
      cleanFields[key] = value
    }

    const consent = rawDestination.consent
    if (!isRecord(consent)) {
      return fail(400, 'missing_consent', 'Each destination needs a consent record.')
    }
    const consented = consent.fields_consented
    if (!Array.isArray(consented) || consented.some((value) => typeof value !== 'string')) {
      return fail(400, 'invalid_consent', 'The consent fields must be a list of field names.')
    }
    if (!sameStrings(consented as string[], keys)) {
      return fail(
        400,
        'consent_mismatch',
        'Consent must list exactly the fields being shared with this destination.',
      )
    }

    const consentVersion = consent.consent_text_version
    if (
      typeof consentVersion !== 'string' ||
      consentVersion.length === 0 ||
      consentVersion.length > MAX_CONSENT_TEXT_VERSION
    ) {
      return fail(400, 'invalid_consent_version', 'The consent text version is required.')
    }

    destinations.push({
      destination_id: canonicalDestination,
      need: need as Need,
      fields: cleanFields,
      consent: {
        fields_consented: [...(consented as string[])],
        consent_text_version: consentVersion,
      },
    })
  }

  return {
    ok: true,
    value: {
      pathway: 'support_request',
      age_group: body.age_group.trim(),
      language: body.language as Language,
      pin,
      recovery_word: recoveryWord,
      channel: channel as Channel,
      destinations,
    },
  }
}

export function validateCaseAndPin(body: unknown):
  | { ok: true; case_code: string; pin: string }
  | ValidationFailure {
  if (!isRecord(body)) {
    return fail(400, 'invalid_body', 'The request body must be a JSON object.')
  }
  if (typeof body.case_code !== 'string' || body.case_code.trim().length === 0) {
    return fail(400, 'missing_case_code', 'Enter your case code and PIN.')
  }
  const pin = normalizePin(body.pin)
  if (!pin) {
    return fail(400, 'invalid_pin', 'The PIN must be 4 to 6 digits.')
  }
  return { ok: true, case_code: body.case_code.trim(), pin }
}
