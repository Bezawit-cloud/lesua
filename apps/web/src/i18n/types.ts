export type Language = 'am' | 'en' | 'om' | 'ti'

export type StringStatus = 'reviewed' | 'pending'

/**
 * Every visible string carries its translation status. Nothing in this
 * milestone is marked reviewed: a human reviewer has not seen it yet.
 */
export interface LocalizedString {
  value: string
  status: StringStatus
}

export type Dictionary = Record<string, LocalizedString>

export const LANGUAGES: ReadonlyArray<{
  code: Language
  label: string
  preview: boolean
}> = [
  { code: 'am', label: 'አማርኛ', preview: false },
  { code: 'en', label: 'English', preview: false },
  { code: 'om', label: 'Afaan Oromoo', preview: true },
  { code: 'ti', label: 'ትግርኛ', preview: true },
]
