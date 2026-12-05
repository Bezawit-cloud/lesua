import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  addSubmissionId,
  isOpportunitySaved,
  readSavedOpportunityIds,
  readSubmissionIds,
  saveOpportunity,
  toggleOpportunitySaved,
  unsaveOpportunity,
} from './opportunities'
import { clearEverything } from './session'
import { KEYS } from './storage'

beforeEach(() => {
  window.localStorage.clear()
  window.sessionStorage.clear()
})

afterEach(() => {
  window.localStorage.clear()
  window.sessionStorage.clear()
})

describe('saved opportunities', () => {
  it('saves one listing once and reads it back', () => {
    expect(readSavedOpportunityIds()).toEqual([])
    saveOpportunity('c1000000-0000-4000-8000-000000000001')
    saveOpportunity('c1000000-0000-4000-8000-000000000001')
    expect(readSavedOpportunityIds()).toEqual([
      'c1000000-0000-4000-8000-000000000001',
    ])
    expect(isOpportunitySaved('c1000000-0000-4000-8000-000000000001')).toBe(true)
  })

  it('toggles a listing on and off', () => {
    const id = 'c1000000-0000-4000-8000-000000000002'
    expect(toggleOpportunitySaved(id)).toBe(true)
    expect(isOpportunitySaved(id)).toBe(true)
    expect(toggleOpportunitySaved(id)).toBe(false)
    expect(isOpportunitySaved(id)).toBe(false)
  })

  it('removes a saved listing without touching the others', () => {
    saveOpportunity('a')
    saveOpportunity('b')
    unsaveOpportunity('a')
    expect(readSavedOpportunityIds()).toEqual(['b'])
  })

  it('persists on the device and is wiped by Clear my session', () => {
    saveOpportunity('c1000000-0000-4000-8000-000000000003')
    expect(window.localStorage.getItem(KEYS.opportunitySaved)).toBeTruthy()

    clearEverything()

    expect(window.localStorage.getItem(KEYS.opportunitySaved)).toBeNull()
    expect(readSavedOpportunityIds()).toEqual([])
  })
})

describe('shared opportunity submissions', () => {
  it('keeps submission ids on the device without duplicates', () => {
    expect(readSubmissionIds()).toEqual([])
    addSubmissionId('f1000000-0000-4000-8000-000000000001')
    addSubmissionId('f1000000-0000-4000-8000-000000000001')
    addSubmissionId('f1000000-0000-4000-8000-000000000002')
    expect(readSubmissionIds()).toEqual([
      'f1000000-0000-4000-8000-000000000001',
      'f1000000-0000-4000-8000-000000000002',
    ])
  })

  it('is wiped by Clear my session', () => {
    addSubmissionId('f1000000-0000-4000-8000-000000000001')
    expect(window.localStorage.getItem(KEYS.opportunitySubmissions)).toBeTruthy()

    clearEverything()

    expect(window.localStorage.getItem(KEYS.opportunitySubmissions)).toBeNull()
    expect(readSubmissionIds()).toEqual([])
  })
})
