import { describe, expect, it } from 'vitest'
import { am } from './am'
import { en } from './en'
import { translate } from './index'

describe('i18n', () => {
  it('has the same keys in Amharic and English', () => {
    expect(Object.keys(am).sort()).toEqual(Object.keys(en).sort())
  })

  it('marks nothing reviewed yet', () => {
    for (const dictionary of [am, en]) {
      for (const entry of Object.values(dictionary)) {
        expect(entry.status).toBe('pending')
      }
    }
  })

  it('keeps Amharic values free of Latin-script words', () => {
    for (const [key, entry] of Object.entries(am)) {
      expect(entry.value, key).toMatch(/[\u1200-\u137F]/)
      expect(entry.value, key).not.toMatch(/[A-Za-z]{2,}/)
    }
  })

  it('falls back to English for preview languages and flags it', () => {
    const result = translate('om', 'app.name')
    expect(result.text).toBe('Lesua')
    expect(result.fallback).toBe(true)
  })

  it('contains no Binawkew removed text, helplines or phone-like digits', () => {
    const banned = [
      '7711',
      '6388',
      '8044',
      '7200',
      '97%',
      '13 girls',
      'The last sentence',
      'Publish only EWLA',
      'Part D',
      '97 በመቶ',
      '13 ልጃገረዶች',
      'የካርዱ የመጨረሻ',
    ]
    for (const dictionary of [am, en]) {
      for (const [key, entry] of Object.entries(dictionary)) {
        for (const bad of banned) expect(entry.value, `${key}: ${bad}`).not.toContain(bad)
        expect(entry.value, key).not.toMatch(/(?:\+251|0[79][0-9]{8}|\b9[0-9]{2}\b)/)
      }
    }
  })
})
