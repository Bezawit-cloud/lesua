import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { normalizeForMatch } from './crisis.js'

export interface KeywordConfigFile {
  review_status?: string
  keywords?: Record<string, unknown>
}

export function configFilePath(fileName: string): string {
  return fileURLToPath(new URL(`../../../../config/${fileName}`, import.meta.url))
}

/** Load and validate one English/Amharic keyword config. */
export function loadKeywordConfig(file: string): string[] {
  const raw: unknown = JSON.parse(readFileSync(file, 'utf8'))
  if (typeof raw !== 'object' || raw === null) {
    throw new Error(`${file} must contain an object`)
  }
  const data = raw as KeywordConfigFile
  if (typeof data.keywords !== 'object' || data.keywords === null) {
    throw new Error(`${file} is missing keywords`)
  }

  const keywords: string[] = []
  for (const value of Object.values(data.keywords)) {
    if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
      throw new Error(`${file} keyword lists must be arrays of strings`)
    }
    for (const keyword of value) {
      const normalized = normalizeForMatch(keyword)
      if (normalized !== '') keywords.push(normalized)
    }
  }
  return [...new Set(keywords)]
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** English terms match whole words; Ethiopic terms match as substrings. */
export function matchesConfiguredKeywords(
  text: string,
  keywords: readonly string[],
): boolean {
  const normalized = normalizeForMatch(text)
  if (normalized === '') return false

  return keywords.some((keyword) => {
    if (/^[a-z0-9 ]+$/.test(keyword)) {
      return new RegExp(`\\b${escapeRegExp(keyword)}\\b`).test(normalized)
    }
    return normalized.includes(keyword)
  })
}
