import {
  configFilePath,
  loadKeywordConfig,
  matchesConfiguredKeywords,
} from './keywordConfig.js'

const defaultFile = configFilePath('legal-keywords.json')

let cached: string[] | null = null

export function loadLegalKeywords(file = defaultFile): string[] {
  if (file === defaultFile && cached) return cached
  const keywords = loadKeywordConfig(file)
  if (file === defaultFile) cached = keywords
  return keywords
}

export function matchesLegal(text: string, keywords = loadLegalKeywords()): boolean {
  return matchesConfiguredKeywords(text, keywords)
}
