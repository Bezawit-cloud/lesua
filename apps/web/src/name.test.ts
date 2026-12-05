import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, '../../..')

const OLD_NAME = /leswa/i
const OLD_AMHARIC = 'ለስዋ'

/**
 * Internal identifiers that are deliberately not renamed: storage keys,
 * the service-worker cache, the npm scope, test hooks and DB-credential
 * defaults. Only user-facing text must use the new name.
 */
const ALLOWED_INTERNAL = /(leswa[.\-_])|(@leswa[./])|(__leswa)|(relationship_with_leswa)|(postgres:\/\/leswa:)/

function stripInternal(text: string): string {
  return text.replace(ALLOWED_INTERNAL, '')
}

function i18nValues(file: string): string[] {
  const source = readFileSync(path.join(repo, file), 'utf8')
  const single = [...source.matchAll(/value:\s*'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1])
  const double = [...source.matchAll(/value:\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1])
  return [...single, ...double]
}

function userFile(relative: string): string {
  return readFileSync(path.join(repo, relative), 'utf8')
}

describe('the product is named Lesua (ለሷ) everywhere user-facing', () => {
  it('keeps the old name out of every Amharic string', () => {
    for (const value of i18nValues('apps/web/src/i18n/am.ts')) {
      expect(value.toLowerCase()).not.toMatch(OLD_NAME)
      expect(value).not.toContain(OLD_AMHARIC)
    }
  })

  it('keeps the old name out of every English string', () => {
    for (const value of i18nValues('apps/web/src/i18n/en.ts')) {
      expect(value).not.toMatch(OLD_NAME)
      expect(value).not.toContain(OLD_AMHARIC)
    }
  })

  it('keeps the old name out of the HTML shell, manifest and service worker', () => {
    for (const file of [
      'apps/web/index.html',
      'apps/web/public/manifest.webmanifest',
      'apps/web/public/sw.js',
    ]) {
      const text = stripInternal(userFile(file))
      expect(text, file).not.toMatch(OLD_NAME)
      expect(text, file).not.toContain(OLD_AMHARIC)
    }
  })

  it('keeps the old name out of the server-rendered USSD page and canned texts', () => {
    for (const file of [
      'apps/api/src/routes/ussd.ts',
      'apps/api/src/ussd/text.ts',
      'apps/api/src/assistant/text.ts',
      'apps/api/src/assistant/prompt.ts',
    ]) {
      const text = stripInternal(userFile(file))
      expect(text, file).not.toMatch(OLD_NAME)
      expect(text, file).not.toContain(OLD_AMHARIC)
    }
  })

  it('keeps the old name out of seed text and the favicon label', () => {
    const seed = stripInternal(userFile('db/seed.sql'))
    expect(seed).not.toMatch(OLD_NAME)
    expect(seed).not.toContain(OLD_AMHARIC)
    expect(userFile('apps/web/public/favicon.svg')).not.toMatch(OLD_NAME)
  })
})
