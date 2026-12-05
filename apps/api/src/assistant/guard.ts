/**
 * Output guards for assistant answers.
 *
 * Phone numbers are never trusted to the model. A sentence that contains an
 * unverified phone-like string is removed whole, so no "[phone number removed]"
 * placeholder or partial contact detail remains.
 *
 * Legal terms are checked against the entries actually supplied to the model.
 */
import { normalizeForMatch } from './crisis.js'

const CANDIDATE_PATTERN =
  /(?:\+251[\s().-]?[79](?:[\s().-]?\d){8}|\b251[79](?:[\s().-]?\d){8}\b|\b0[79](?:[\s().-]?\d){8}\b|\+\d[\d\s().-]{5,}\d|\b(?:[789]\d{3}|9\d{2})\b)/g

const LEGAL_TERMS = [
  { value: 'law', latin: true },
  { value: 'court', latin: true },
  { value: 'custody', latin: true },
  { value: 'ሕግ', latin: false },
  { value: 'ህግ', latin: false },
  { value: 'ፍርድ', latin: false },
  { value: 'ፍርድ ቤት', latin: false },
  { value: 'ጥበቃ', latin: false },
] as const

function digitsOf(value: string): string {
  return value.replace(/\D/g, '')
}

function variantsOf(phone: string): string[] {
  const digits = digitsOf(phone)
  if (digits === '') return []
  const variants = new Set<string>([digits])
  if (digits.startsWith('251')) variants.add(`0${digits.slice(3)}`)
  if (digits.startsWith('0')) variants.add(`251${digits.slice(1)}`)
  if (digits.length >= 9) variants.add(digits.slice(-9))
  return [...variants]
}

function allowedSet(verifiedPhones: readonly string[]): Set<string> {
  const allowed = new Set<string>()
  for (const phone of verifiedPhones) {
    for (const variant of variantsOf(phone)) allowed.add(variant)
  }
  return allowed
}

export function extractPhoneCandidates(text: string): string[] {
  return text.match(CANDIDATE_PATTERN) ?? []
}

function hasUnverifiedPhone(text: string, allowed: Set<string>): boolean {
  return extractPhoneCandidates(text).some((candidate) => {
    const digits = digitsOf(candidate)
    return digits.length >= 3 && !allowed.has(digits)
  })
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?።])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence !== '')
}

/**
 * Drop every sentence containing an unverified phone-like string. A verified
 * number is kept exactly as written. If all sentences are dropped, the caller
 * receives an empty string and shows the no-match fallback instead.
 */
export function stripUnverifiedPhones(
  text: string,
  verifiedPhones: readonly string[],
): string {
  const allowed = allowedSet(verifiedPhones)
  return splitSentences(text)
    .filter((sentence) => !hasUnverifiedPhone(sentence, allowed))
    .join(' ')
    .trim()
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function termPresent(text: string, term: string, latin: boolean): boolean {
  if (latin) {
    return new RegExp(`\\b${escapeRegExp(term)}\\b`).test(text)
  }
  return text.includes(term)
}

/**
 * Legal terms in the answer that the retrieved entries do not contain. Latin
 * terms match whole words; Ethiopic terms match as substrings.
 */
export function unsupportedLegalTerms(
  answer: string,
  entriesText: string,
): string[] {
  const normalizedAnswer = normalizeForMatch(answer)
  const normalizedEntries = normalizeForMatch(entriesText)
  return LEGAL_TERMS.filter(({ value, latin }) => {
    const term = normalizeForMatch(value)
    return (
      term !== '' &&
      termPresent(normalizedAnswer, term, latin) &&
      !termPresent(normalizedEntries, term, latin)
    )
  }).map(({ value }) => value)
}
