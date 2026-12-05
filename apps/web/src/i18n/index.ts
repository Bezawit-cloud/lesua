import { am } from './am'
import { en } from './en'
import type { Dictionary, Language, LocalizedString } from './types'

export * from './types'
export { am } from './am'
export { en } from './en'

const dictionaries: Record<Language, Dictionary> = {
  am,
  en,
  // Oromo and Tigrinya are preview languages: they show English until a
  // reviewer supplies and approves them. Do not machine-translate them.
  om: en,
  ti: en,
}

export interface Translation {
  text: string
  status: LocalizedString['status']
  /** True when the requested language fell back to English. */
  fallback: boolean
  language: Language
}

export function translate(language: Language, key: string): Translation {
  const dictionary = dictionaries[language] ?? en
  const entry = dictionary[key] ?? en[key]
  if (!entry) {
    // A missing key is itself an unreviewed string; never throw in the UI.
    return { text: key, status: 'pending', fallback: true, language }
  }
  return {
    text: entry.value,
    status: entry.status,
    fallback: language === 'om' || language === 'ti',
    language,
  }
}
