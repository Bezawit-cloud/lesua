import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, '../../..')
const webSrc = path.join(repo, 'apps', 'web', 'src')

const HEX = /#[0-9a-fA-F]{3,8}\b/g
const COLOUR_FN = /\b(?:rgb|rgba|hsl|hsla)\s*\(/g
// Default Tailwind palette classes are banned. Custom tokens such as
// bg-surface-peach, bg-sage-tint and bg-rose-tint are allowed.
const DEFAULT_PALETTE =
  /\b(?:text|bg|border|ring|divide|from|via|to|fill|stroke|shadow|accent|caret|decoration|placeholder)-(?:(?:white|black)\b|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b)/g

function walk(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...walk(full))
    else out.push(full)
  }
  return out
}

function rel(file: string): string {
  return path.relative(repo, file)
}

describe('single palette', () => {
  it('defines every DESIGN.md colour token in index.css', () => {
    const css = readFileSync(path.join(webSrc, 'index.css'), 'utf8').toLowerCase()
    for (const token of [
      '--color-surface: #fff5e9',
      '--color-surface-card: #ffffff',
      '--color-surface-peach: #fad2b8',
      '--color-primary: #f4a261',
      '--color-on-primary: #49352a',
      '--color-on-surface: #49352a',
      '--color-secondary-text: #756a64',
      '--color-sage-tint: #e8efe8',
      '--color-rose-tint: #f4e6e6',
      '--color-outline: #ece4dd',
      '--color-ussd-screen: #efece6',
      '--color-ussd-keypad: #e4ded7',
    ]) {
      expect(css, token).toContain(token)
    }
  })

  it('has no hard-coded colour or default palette class outside the tokens', () => {
    const violations: string[] = []
    for (const file of walk(webSrc)) {
      if (!/\.(tsx|ts)$/.test(file)) continue
      if (/\.test\.(ts|tsx)$/.test(file)) continue
      const text = readFileSync(file, 'utf8')
      for (const [label, regex] of [
        ['hex colour', HEX],
        ['rgb/hsl colour', COLOUR_FN],
        ['default palette class', DEFAULT_PALETTE],
      ] as const) {
        const matches = text.match(regex)
        if (matches) violations.push(`${rel(file)}: ${label}: ${[...new Set(matches)].join(', ')}`)
      }
    }
    expect(violations).toEqual([])
  })

  it('keeps index.css free of raw colours outside the @theme token block', () => {
    const css = readFileSync(path.join(webSrc, 'index.css'), 'utf8')
    const theme = css.match(/@theme\s*\{[\s\S]*?\n\}/)?.[0] ?? ''
    expect(theme).not.toBe('')
    const outside = css.replace(theme, '')
    expect(outside.match(HEX)).toBeNull()
    expect(outside.match(COLOUR_FN)).toBeNull()
  })

  it('keeps the server-rendered USSD page on the same tokens and logo', () => {
    const file = path.join(repo, 'apps', 'api', 'src', 'routes', 'ussd.ts')
    const source = readFileSync(file, 'utf8')
    const tokens = source.match(/:root\s*\{[\s\S]*?\}/)?.[0] ?? ''
    expect(tokens).toContain('--surface: #FFF5E9')
    expect(tokens).toContain('--primary: #F4A261')
    expect(tokens).toContain('--screen: #EFECE6')
    expect(tokens).toContain('--keypad: #E4DED7')
    expect(source).toContain('/logo.webp')

    // Outside the token block, every colour must come from a variable.
    const outside = source.replace(tokens, '')
    expect(outside.match(HEX)).toBeNull()
    expect(outside.match(COLOUR_FN)).toBeNull()
  })
})
