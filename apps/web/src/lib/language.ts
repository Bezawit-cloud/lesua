import { KEYS, readString, writeString } from './storage'

export type Language = 'am' | 'en' | 'om' | 'ti'

export const DEFAULT_LANGUAGE: Language = 'am'

export function isLanguage(value: string | null): value is Language {
  return value === 'am' || value === 'en' || value === 'om' || value === 'ti'
}

export function readLanguage(storage: Storage): Language {
  const value = readString(storage, KEYS.language)
  return isLanguage(value) ? value : DEFAULT_LANGUAGE
}

export function writeLanguage(storage: Storage, language: Language): void {
  writeString(storage, KEYS.language, language)
}
