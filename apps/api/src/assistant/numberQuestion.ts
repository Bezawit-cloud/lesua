import {
  configFilePath,
  loadKeywordConfig,
  matchesConfiguredKeywords,
} from './keywordConfig.js'

const defaultFile = configFilePath('number-keywords.json')

let cached: string[] | null = null

export function loadNumberKeywords(file = defaultFile): string[] {
  if (file === defaultFile && cached) return cached
  const keywords = loadKeywordConfig(file)
  if (file === defaultFile) cached = keywords
  return keywords
}

export function matchesNumberQuestion(
  text: string,
  keywords = loadNumberKeywords(),
): boolean {
  return matchesConfiguredKeywords(text, keywords)
}
