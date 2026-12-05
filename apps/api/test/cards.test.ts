import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createCardRoutes } from '../src/routes/cards.js'
import { createTestDb, type TestDb } from './helpers/pglite.js'
import { Hono } from 'hono'

let db: TestDb
let app: Hono

const KIND_ORDER = [
  'story',
  'knowledge',
  'story',
  'rights',
  'story',
  'knowledge',
  'rights',
  'knowledge',
]

beforeAll(async () => {
  db = await createTestDb({ seed: true })
  app = new Hono()
  app.route('/cards', createCardRoutes(db))
})

afterAll(async () => {
  await db.close().catch(() => {})
})

describe('Binawkew cards', () => {
  it('returns exactly eight cards of alternating kinds with sources', async () => {
    const response = await app.request('/cards?lang=en')
    expect(response.status).toBe(200)
    const body = (await response.json()) as { cards: Array<Record<string, unknown>> }
    expect(body.cards).toHaveLength(8)
    expect(body.cards.map((card) => card.kind)).toEqual(KIND_ORDER)
    for (const card of body.cards) {
      expect(String(card.source_url)).toMatch(/^https:\/\//)
      expect(card.content_warning).toBe(false)
      expect(String(card.card_text).length).toBeGreaterThan(0)
      expect(String(card.detail_text).length).toBeGreaterThan(0)
    }
    // Notes belong to stories only.
    for (const card of body.cards) {
      if (card.kind === 'story') expect(String(card.motivation).length).toBeGreaterThan(0)
      else expect(card.motivation).toBe('')
    }
  })

  it('returns the same pool in Amharic', async () => {
    const response = await app.request('/cards?lang=am')
    const body = (await response.json()) as { cards: Array<Record<string, unknown>> }
    expect(body.cards).toHaveLength(8)
    expect(body.cards[0].title).toBe('ማሚቱ ጋሼ')
    expect(body.cards.map((card) => card.kind)).toEqual(KIND_ORDER)
  })

  it('never ships removed, unverified or phone-like text', async () => {
    const BANNED = [
      '97%',
      '13 girls',
      '7711',
      '6388',
      '8044',
      '7200',
      'The last sentence',
      '97 በመቶ',
      '13 ልጃገረዶች',
      'የካርዱ የመጨረሻ',
      'must',
      'should report',
      "don't give up",
      'be strong',
    ]
    const response = await app.request('/cards?lang=en')
    const body = (await response.json()) as { cards: Array<{ card_text: string; detail_text: string; motivation: string }> }
    for (const card of body.cards) {
      const text = [card.card_text, card.detail_text, card.motivation].join(' ')
      for (const banned of BANNED) expect(text.toLowerCase()).not.toContain(banned.toLowerCase())
      expect(/[0-9]{7,}/.test(text)).toBe(false)
    }
  })

  it('keeps the /cards/current route working on the pool head', async () => {
    const response = await app.request('/cards/current?lang=en')
    expect(response.status).toBe(200)
    const body = (await response.json()) as { card: Record<string, unknown> }
    expect(body.card.kind).toBe('story')
    expect(String(body.card.source_url)).toMatch(/^https:\/\//)
  })
})
