import type { Language } from '../i18n'

/**
 * The support-request state machine. It is deliberately pure: the screens
 * render it and the unit tests drive it without a browser.
 */
export type Need = 'medical' | 'psychosocial' | 'legal' | 'protection' | 'police_info'

export const NEEDS: ReadonlyArray<Need> = [
  'medical',
  'psychosocial',
  'legal',
  'protection',
  'police_info',
]

export type AgeGroup = '18-24' | '25-34' | '35-44' | '45-54' | '55+' | 'under_18'

export const ADULT_AGE_GROUPS: ReadonlyArray<AgeGroup> = [
  '18-24',
  '25-34',
  '35-44',
  '45-54',
  '55+',
]

export type Step =
  | 'intro'
  | 'age'
  | 'under18'
  | 'danger'
  | 'dangerStop'
  | 'language'
  | 'needs'
  | 'contact'
  | 'description'
  | 'readback'
  | 'consent'
  | 'pin'
  | 'submitted'

export interface ReportDraft {
  ageGroup: AgeGroup | null
  danger: 'yes' | 'no' | null
  language: Language
  needs: Need[]
  contactWay: string
  contactTime: string
  description: string
  consents: Partial<Record<Need, boolean>>
}

export interface FlowState {
  step: Step
  draft: ReportDraft
  /** True while she is editing one answer from the read-back screen. */
  editing: boolean
}

const FORWARD: ReadonlyArray<Step> = [
  'intro',
  'age',
  'danger',
  'language',
  'needs',
  'contact',
  'description',
  'readback',
  'consent',
  'pin',
]

const EDITABLE = new Set<Step>(['age', 'danger', 'language', 'needs', 'contact', 'description'])

export function createFlow(language: Language): FlowState {
  return {
    step: 'intro',
    editing: false,
    draft: {
      ageGroup: null,
      danger: null,
      language,
      needs: [],
      contactWay: '',
      contactTime: '',
      description: '',
      consents: {},
    },
  }
}

function withDraft(state: FlowState, patch: Partial<ReportDraft>): FlowState {
  return { ...state, draft: { ...state.draft, ...patch } }
}

export function withAge(state: FlowState, ageGroup: AgeGroup): FlowState {
  return withDraft(state, { ageGroup })
}

export function withDanger(state: FlowState, danger: 'yes' | 'no'): FlowState {
  return withDraft(state, { danger })
}

export function withLanguage(state: FlowState, language: Language): FlowState {
  return withDraft(state, { language })
}

export function toggleNeed(state: FlowState, need: Need): FlowState {
  const selected = state.draft.needs.includes(need)
  const needs = selected
    ? state.draft.needs.filter((value) => value !== need)
    : [...state.draft.needs, need]
  const consents = { ...state.draft.consents }
  if (selected) delete consents[need]
  return withDraft(state, { needs, consents })
}

export function withContact(
  state: FlowState,
  patch: Partial<Pick<ReportDraft, 'contactWay' | 'contactTime'>>,
): FlowState {
  return withDraft(state, patch)
}

export function withDescription(state: FlowState, description: string): FlowState {
  return withDraft(state, { description })
}

export function toggleConsent(state: FlowState, need: Need): FlowState {
  const consents = { ...state.draft.consents, [need]: !state.draft.consents[need] }
  return withDraft(state, { consents })
}

export function beginEdit(state: FlowState, step: Step): FlowState {
  if (!EDITABLE.has(step)) return state
  return { ...state, step, editing: true }
}

/**
 * Move forward. Skipping is just `nextStep` without setting the answer.
 * A yes to immediate danger and an under-18 age are terminal branches.
 */
export function nextStep(state: FlowState): FlowState {
  if (state.step === 'under18' || state.step === 'dangerStop' || state.step === 'submitted') {
    return state
  }

  if (state.step === 'age' && state.draft.ageGroup === 'under_18') {
    return { ...state, step: 'under18', editing: false }
  }

  if (state.step === 'danger' && state.draft.danger === 'yes') {
    return { ...state, step: 'dangerStop', editing: false }
  }

  if (state.editing && EDITABLE.has(state.step)) {
    return { ...state, step: 'readback', editing: false }
  }

  const index = FORWARD.indexOf(state.step)
  if (index < 0) return state
  const next = FORWARD[index + 1] ?? 'submitted'
  return { ...state, step: next, editing: false }
}

export function previousStep(state: FlowState): FlowState {
  if (state.editing) return { ...state, step: 'readback', editing: false }

  switch (state.step) {
    case 'intro':
      return state
    case 'age':
      return { ...state, step: 'intro' }
    case 'under18':
      return { ...state, step: 'age' }
    case 'danger':
      return { ...state, step: 'age' }
    case 'dangerStop':
      return { ...state, step: 'danger' }
    case 'language':
      return { ...state, step: 'danger' }
    case 'needs':
      return { ...state, step: 'language' }
    case 'contact':
      return { ...state, step: 'needs' }
    case 'description':
      return { ...state, step: 'contact' }
    case 'readback':
      return { ...state, step: 'description' }
    case 'consent':
      return { ...state, step: 'readback' }
    case 'pin':
      return { ...state, step: 'consent' }
    case 'submitted':
      return state
    default:
      return state
  }
}

/** The exact field names and values that would be shared with each referral. */
export function fieldsForDraft(draft: ReportDraft): Record<string, string> {
  const fields: Record<string, string> = {}

  if (draft.ageGroup && draft.ageGroup !== 'under_18') {
    fields.age_group = draft.ageGroup
  }

  const summary = draft.description.trim()
  if (summary) fields.need_summary = summary

  const contact = [draft.contactWay.trim(), draft.contactTime.trim()]
    .filter((value) => value.length > 0)
    .join(' · ')
  if (contact) fields.safe_contact = contact

  return fields
}

export function allNeedsConsented(draft: ReportDraft): boolean {
  return draft.needs.length > 0 && draft.needs.every((need) => draft.consents[need] === true)
}

export interface SubmitDestination {
  destination_id: string
  need: Need
  fields: Record<string, string>
  consent: {
    fields_consented: string[]
    consent_text_version: string
  }
}

export interface SubmitPayload {
  pathway: 'support_request'
  age_group: string
  language: Language
  pin: string
  channel: 'telegram'
  destinations: SubmitDestination[]
  recovery_word?: string
}

/**
 * One referral per need against the destination the caller resolved from
 * /providers. The same destination id may appear more than once.
 */
export function buildSubmitPayload(
  draft: ReportDraft,
  destinationId: string,
  pin: string,
  recoveryWord?: string,
): SubmitPayload {
  if (draft.ageGroup === 'under_18') {
    throw new Error('under-18 requests are not collected')
  }
  const fields = fieldsForDraft(draft)
  const fieldsConsented = Object.keys(fields)

  return {
    pathway: 'support_request',
    age_group: draft.ageGroup ?? 'adult',
    language: draft.language,
    pin,
    ...(recoveryWord && recoveryWord.trim() !== ''
      ? { recovery_word: recoveryWord.trim().toLowerCase() }
      : {}),
    channel: 'telegram',
    destinations: draft.needs.map((need) => ({
      destination_id: destinationId,
      need,
      fields: { ...fields },
      consent: {
        fields_consented: [...fieldsConsented],
        consent_text_version: 'demo-v1',
      },
    })),
  }
}
