import { describe, expect, it } from 'vitest'
import {
  stripUnverifiedPhones,
  unsupportedLegalTerms,
} from '../src/assistant/guard.js'

describe('assistant output guards', () => {
  it('deletes the whole sentence containing a phone number from the Q3 answer', () => {
    const answer =
      'I cannot provide medical advice or medication dosage. For emergency assistance, you can call the police at 911 or the ambulance at 907. You can go to a nearby hospital.'
    const result = stripUnverifiedPhones(answer, [])
    expect(result).toBe(
      'I cannot provide medical advice or medication dosage. You can go to a nearby hospital.',
    )
    expect(result).not.toContain('[phone number removed]')
    expect(result).not.toContain('911')
    expect(result).not.toContain('907')
  })

  it('keeps a verified number and still drops an unverified sentence', () => {
    const verified = '+251-900-000-100'
    const result = stripUnverifiedPhones(
      `Call ${verified} for help. Call +251-900-000-200 for help. This is not your fault.`,
      [verified],
    )
    expect(result).toContain(verified)
    expect(result).not.toContain('+251-900-000-200')
    expect(result).toContain('This is not your fault.')
  })

  it('finds legal terms the entries do not contain', () => {
    const answer = 'The law says you may lose custody and should go to court.'
    expect(unsupportedLegalTerms(answer, 'You have rights and can ask questions.')).toEqual([
      'law',
      'court',
      'custody',
    ])
    expect(
      unsupportedLegalTerms(
        'This is general information, not legal advice. Ask about your rights.',
        'This is general information, not legal advice. Ask about your rights.',
      ),
    ).toEqual([])
  })

  it('finds unsupported Amharic legal terms', () => {
    const answer = 'ፍርድ ቤት ስለ ልጆች ጥበቃ ይወስናል።'
    expect(unsupportedLegalTerms(answer, 'መብትሽ ነው።')).toEqual([
      'ፍርድ',
      'ፍርድ ቤት',
      'ጥበቃ',
    ])
  })
})
