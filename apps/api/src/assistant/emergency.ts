import type { KeywordConfigFile } from './keywordConfig.js'
import {
  configFilePath,
  loadKeywordConfig,
  matchesConfiguredKeywords,
} from './keywordConfig.js'

export type { KeywordConfigFile }

const defaultFile = configFilePath('emergency-keywords.json')

let cached: string[] | null = null

/** Load and validate the emergency keyword config once. */
export function loadEmergencyKeywords(file = defaultFile): string[] {
  if (file === defaultFile && cached) return cached
  const keywords = loadKeywordConfig(file)
  if (file === defaultFile) cached = keywords
  return keywords
}

/**
 * True when the question contains an emergency/medical keyword. English terms
 * match whole words after normalization; Ethiopic terms match as substrings.
 */
export function matchesEmergency(
  text: string,
  keywords = loadEmergencyKeywords(),
): boolean {
  return matchesConfiguredKeywords(text, keywords)
}
