import { describe, expect, it } from 'vitest'
import {
  allNeedsConsented,
  beginEdit,
  buildSubmitPayload,
  createFlow,
  fieldsForDraft,
  nextStep,
  previousStep,
  toggleConsent,
  toggleNeed,
  withAge,
  withContact,
  withDanger,
  withDescription,
  withLanguage,
  type Need,
} from './reportFlow'

const ALL_NEEDS: Need[] = ['medical', 'psychosocial', 'legal', 'protection', 'police_info']

describe('report state machine', () => {
  it('starts at the confidentiality explanation', () => {
    expect(createFlow('am').step).toBe('intro')
  })

  it('skips a question by advancing without an answer', () => {
    let state = createFlow('am')
    state = nextStep(state) // intro -> age
    expect(state.step).toBe('age')

    state = nextStep(state) // skip age
    expect(state.step).toBe('danger')
    expect(state.draft.ageGroup).toBeNull()

    state = nextStep(state) // skip danger
    expect(state.step).toBe('language')
  })

  it('keeps the order through read-back, consent and PIN', () => {
    let state = createFlow('am')
    state = withAge(state, '25-34')
    state = nextStep(state) // intro -> age
    state = nextStep(state) // age -> danger
    state = withDanger(state, 'no')
    state = nextStep(state) // danger -> language
    state = withLanguage(state, 'en')
    state = nextStep(state) // language -> needs
    state = toggleNeed(state, 'legal')
    state = nextStep(state) // needs -> contact
    state = withContact(state, { contactWay: 'Telegram' })
    state = nextStep(state) // contact -> description
    state = withDescription(state, 'A short note')
    state = nextStep(state) // description -> readback
    expect(state.step).toBe('readback')
    state = nextStep(state)
    expect(state.step).toBe('consent')
    state = nextStep(state)
    expect(state.step).toBe('pin')
  })

  it('goes back one screen at a time', () => {
    let state = createFlow('am')
    state = nextStep(state) // age
    state = nextStep(state) // danger
    state = nextStep(state) // language
    state = nextStep(state) // needs
    state = nextStep(state) // contact
    state = nextStep(state) // description
    expect(state.step).toBe('description')
    state = previousStep(state)
    expect(state.step).toBe('contact')
    state = previousStep(state)
    expect(state.step).toBe('needs')
    state = previousStep(state)
    expect(state.step).toBe('language')
  })

  it('stops the adult flow for an under-18 answer', () => {
    let state = createFlow('am')
    state = nextStep(state) // age
    state = withAge(state, 'under_18')
    state = nextStep(state)
    expect(state.step).toBe('under18')
    expect(nextStep(state).step).toBe('under18')
    expect(previousStep(state).step).toBe('age')
  })

  it('stops the questionnaire for immediate danger', () => {
    let state = createFlow('am')
    state = nextStep(state) // age
    state = nextStep(state) // danger
    state = withDanger(state, 'yes')
    state = nextStep(state)
    expect(state.step).toBe('dangerStop')
    expect(nextStep(state).step).toBe('dangerStop')
    expect(previousStep(state).step).toBe('danger')
  })

  it('treats a danger answer of no as a normal continuation', () => {
    let state = createFlow('am')
    state = nextStep(state)
    state = nextStep(state)
    state = withDanger(state, 'no')
    state = nextStep(state)
    expect(state.step).toBe('language')
  })

  it('edits one answer and returns to the read-back', () => {
    let state = createFlow('am')
    state = withAge(state, '25-34')
    state = nextStep(state)
    state = nextStep(state)
    state = withDanger(state, 'no')
    state = nextStep(state)
    state = nextStep(state) // needs
    state = nextStep(state) // contact
    state = nextStep(state) // description
    state = nextStep(state) // readback

    state = beginEdit(state, 'description')
    expect(state.step).toBe('description')
    expect(state.editing).toBe(true)
    state = withDescription(state, 'Edited note')
    state = nextStep(state)
    expect(state.step).toBe('readback')
    expect(state.editing).toBe(false)
    expect(state.draft.description).toBe('Edited note')
  })

  it('toggles needs and clears consent for a removed need', () => {
    let state = createFlow('am')
    state = toggleNeed(state, 'medical')
    state = toggleNeed(state, 'legal')
    expect(state.draft.needs).toEqual(['medical', 'legal'])
    state = toggleConsent(state, 'medical')
    expect(state.draft.consents.medical).toBe(true)
    state = toggleNeed(state, 'medical')
    expect(state.draft.needs).toEqual(['legal'])
    expect(state.draft.consents.medical).toBeUndefined()
  })

  it('requires a tap for every need before consent is complete', () => {
    let state = createFlow('am')
    state = toggleNeed(state, 'medical')
    state = toggleNeed(state, 'protection')
    expect(allNeedsConsented(state.draft)).toBe(false)
    state = toggleConsent(state, 'medical')
    expect(allNeedsConsented(state.draft)).toBe(false)
    state = toggleConsent(state, 'protection')
    expect(allNeedsConsented(state.draft)).toBe(true)
  })
})

describe('submit payload', () => {
  it('builds one referral per need against the same destination', () => {
    let state = createFlow('am')
    state = withAge(state, '25-34')
    state = withLanguage(state, 'am')
    state = withDescription(state, 'A short note')
    state = withContact(state, { contactWay: 'Telegram', contactTime: 'after 6pm' })
    state = toggleNeed(state, 'medical')
    state = toggleNeed(state, 'legal')

    const payload = buildSubmitPayload(state.draft, 'destination-from-api', '2468')
    expect(payload.destinations).toHaveLength(2)
    expect(payload.destinations.map((item) => item.need)).toEqual(['medical', 'legal'])
    for (const destination of payload.destinations) {
      expect(destination.destination_id).toBe('destination-from-api')
      expect(destination.consent.fields_consented.sort()).toEqual(
        Object.keys(destination.fields).sort(),
      )
    }
    expect(payload.destinations[0].fields).toEqual({
      age_group: '25-34',
      need_summary: 'A short note',
      safe_contact: 'Telegram · after 6pm',
    })
  })

  it('omits empty optional fields', () => {
    let state = createFlow('en')
    state = withAge(state, '18-24')
    expect(fieldsForDraft(state.draft)).toEqual({ age_group: '18-24' })

    state = withDescription(state, '   ')
    state = withContact(state, { contactWay: '', contactTime: ' ' })
    expect(fieldsForDraft(state.draft)).toEqual({ age_group: '18-24' })
  })

  it('uses an adult fallback when the age question was skipped', () => {
    const state = createFlow('en')
    const payload = buildSubmitPayload(state.draft, 'destination-from-api', '1234')
    expect(payload.age_group).toBe('adult')
  })

  it('refuses to build an under-18 referral', () => {
    let state = createFlow('en')
    state = withAge(state, 'under_18')
    expect(() => buildSubmitPayload(state.draft, 'destination-from-api', '1234')).toThrow(
      /under-18/,
    )
  })

  it('keeps every need list available for a single-select flow', () => {
    expect(ALL_NEEDS).toHaveLength(5)
  })
})
