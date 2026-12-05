import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, '../../..')

/**
 * Candidate and excluded numbers must never be stored in the repo or shown.
 * The only phone numbers allowed in shipped surfaces are the four confirmed
 * ones: 991, 907, 7711 and 8797.
 */
const CONFIRMED = ['991', '907', '7711', '8797']
const BANNED = ['5508783', '5508759', '116672290', '5508394', '7200', '6388']

/** Shipped surfaces only; planning documents are not part of the product. */
const SHIPPED_FILES = [
  'db/seed.sql',
  'db/providers.verified.json',
  'apps/web/index.html',
  'apps/web/public/manifest.webmanifest',
  'apps/web/public/sw.js',
  'apps/web/public/favicon.svg',
]
const SHIPPED_DIRS = ['apps/web/src', 'apps/api/src']

function shippedText(): string {
  let text = ''
  for (const file of SHIPPED_FILES) text += `\n${readFileSync(path.join(repo, file), 'utf8')}`
  for (const dir of SHIPPED_DIRS) {
    const { readdirSync, statSync } = require('node:fs')
    const walk = (entry: string): void => {
      for (const name of readdirSync(entry)) {
        const full = path.join(entry, name)
        if (statSync(full).isDirectory()) walk(full)
        else if (/\.(ts|tsx|css|html|svg|json)$/.test(name) && !/test/.test(name)) {
          text += `\n${readFileSync(full, 'utf8')}`
        }
      }
    }
    walk(path.join(repo, dir))
  }
  return text
}

function i18nValues(file: string): Array<[string, string]> {
  const source = readFileSync(path.join(repo, file), 'utf8')
  const pairs: Array<[string, string]> = []
  for (const m of source.matchAll(/'([^']+)':\s*\{\s*value:/g)) pairs.push([m[1], ''])
  for (const m of source.matchAll(/'([^']+)'\s*:\s*\{\s*value:\s*'((?:[^'\\]|\\.)*)'/g)) {
    pairs.push([m[1], m[2]])
  }
  return pairs.filter(([key]) => !key.startsWith('admin.'))
}

describe('confirmed contact numbers', () => {
  it('never stores a candidate or excluded number in a shipped surface', () => {
    const text = shippedText()
    for (const number of BANNED) {
      expect(text, number).not.toContain(number)
    }
  })

  it('stores exactly the four confirmed numbers in the provider records', () => {
    const text = readFileSync(path.join(repo, 'db/providers.verified.json'), 'utf8')
    for (const number of CONFIRMED) {
      expect(text).toContain(`"phone": "${number}"`)
    }
    const phones = [...text.matchAll(/"phone": "([^"]*)"/g)].map((m) => m[1])
    for (const phone of phones) {
      expect(CONFIRMED, phone).toContain(phone)
    }
  })

  it('never shows the word verified in user-facing i18n strings', () => {
    // The admin console is internal staff tooling and keeps its own labels.
    for (const file of ['apps/web/src/i18n/en.ts', 'apps/web/src/i18n/am.ts']) {
      for (const [key, value] of i18nValues(file)) {
        expect(value.toLowerCase(), `${file}:${key}`).not.toContain('verified')
        expect(value, `${file}:${key}`).not.toMatch(/ተመረመረ|ተረጋገጠ|የተመረመሩ|የተረጋገጠ/)
      }
    }
  })
})
