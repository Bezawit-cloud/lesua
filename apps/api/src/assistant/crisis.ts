import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export interface CrisisPhraseFile {
  review_status?: string
  phrases?: Record<string, unknown>
}

const defaultFile = fileURLToPath(
  new URL('../../../../config/crisis-phrases.json', import.meta.url),
)

let cached: string[] | null = null

/**
 * Normalize text for literal phrase matching. Curly apostrophes, punctuation
 * and extra whitespace should not decide whether a crisis phrase matches.
 */
export function normalizeForMatch(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function phrasesFrom(raw: unknown): string[] {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('config/crisis-phrases.json must contain an object')
  }
  const data = raw as CrisisPhraseFile
  if (typeof data.phrases !== 'object' || data.phrases === null) {
    throw new Error('config/crisis-phrases.json is missing phrases')
  }

  const phrases: string[] = []
  for (const value of Object.values(data.phrases)) {
    if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
      throw new Error('each crisis phrase list must be an array of strings')
    }
    for (const phrase of value) {
      const normalized = normalizeForMatch(phrase)
      if (normalized !== '') phrases.push(normalized)
    }
  }
  return [...new Set(phrases)]
}

/** Load and validate the config once. A broken file fails closed and loudly. */
export function loadCrisisPhrases(file = defaultFile): string[] {
  if (file === defaultFile && cached) return cached
  const raw: unknown = JSON.parse(readFileSync(file, 'utf8'))
  const phrases = phrasesFrom(raw)
  if (file === defaultFile) cached = phrases
  return phrases
}

/** True when the user's message contains a configured crisis phrase. */
export function matchesCrisis(text: string, phrases = loadCrisisPhrases()): boolean {
  const normalized = normalizeForMatch(text)
  if (normalized === '') return false
  return phrases.some((phrase) => normalized.includes(phrase))
}
