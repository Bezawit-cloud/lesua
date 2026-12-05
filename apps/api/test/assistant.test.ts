import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Hono } from 'hono'
import { createApp } from '../src/app.js'
import { createLiveAddis } from '../src/ai/live.js'
import { createMockAiAdapter } from '../src/ai/mock.js'
import type { AiAdapter } from '../src/ai/types.js'
import { buildSystemPrompt } from '../src/assistant/prompt.js'
import { createAssistantService } from '../src/assistant/service.js'
import { config } from '../src/config.js'
import { createTestDb, type TestDb } from './helpers/pglite.js'

const VERIFIED_PHONE = '991'
const UNLISTED_PHONE = '+251-900-000-200'
const CRISIS_ID = 'e2000000-0000-4000-8000-000000000001'
const UNVERIFIED_CRISIS_ID = 'e2000000-0000-4000-8000-000000000002'

let db: TestDb

beforeEach(async () => {
  db = await createTestDb({ seed: true })
})

afterEach(async () => {
  await db.close()
})

function app(ai?: AiAdapter, allowDraftKnowledge = true): Hono {
  return createApp({
    db,
    webDist: '/nonexistent',
    reportKey: Buffer.alloc(32, 23),
    rateLimit: false,
    allowDraftKnowledge,
    ai: ai ?? createMockAiAdapter(),
  })
}

async function postMessage(
  target: Hono,
  body: unknown,
): Promise<Response> {
  return target.request('/assistant/message', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

function countingMock(): { ai: AiAdapter; calls: () => number } {
  const base = createMockAiAdapter()
  let calls = 0
  return {
    ai: {
      ...base,
      async chat(input) {
        calls += 1
        return base.chat(input)
      },
    },
    calls: () => calls,
  }
}

async function seedCrisisProviders(): Promise<void> {
  await db.query(
    `insert into providers
       (id, name, category, description, services, languages, phone, website, hours,
        public_location, city, accepts_referrals, verified_on, verified_how,
        crisis_card, is_active)
     values
       ($1, 'Police emergency', array['emergency'], '{}'::jsonb, array['helpline'],
        array['am'], $2, null, '24 hours', null, null,
        false, null, 'phone call', true, true),
       ($3, 'Unverified crisis line', array['medical'], '{}'::jsonb, array['helpline'],
        array['am'], $4, null, null, null, 'Addis Ababa',
        false, null, null, true, true)`,
    [CRISIS_ID, VERIFIED_PHONE, UNVERIFIED_CRISIS_ID, UNLISTED_PHONE],
  )
}

describe('POST /assistant/message', () => {
  it('rejects missing, empty, over-long, bad-language and bad-tile input', async () => {
    const target = app()

    expect((await postMessage(target, 'not json')).status).toBe(400)
    expect((await postMessage(target, { text: '   ', language: 'en' })).status).toBe(400)
    expect((await postMessage(target, { text: 'x'.repeat(2001), language: 'en' })).status).toBe(413)
    expect((await postMessage(target, { text: 'hello', language: 'fr' })).status).toBe(400)
    expect(
      (await postMessage(target, { text: 'hello', language: 'en', tile: 'unknown' })).status,
    ).toBe(400)
  })

  it('returns the crisis card and never calls the model', async () => {
    await seedCrisisProviders()
    const { ai, calls } = countingMock()

    for (const input of [
      { text: 'He is going to kill me', language: 'en' },
      { text: 'ሊገድለኝ ነው', language: 'am' },
    ]) {
      const response = await postMessage(app(ai), input)
      expect(response.status).toBe(200)
      const body = (await response.json()) as {
        crisis: boolean
        fallback: boolean
        entry_ids: string[]
        answer: string
        actions: string[]
        crisis_numbers: Array<{ id: string; number: string }>
      }
      expect(body.crisis).toBe(true)
      expect(body.fallback).toBe(false)
      expect(body.entry_ids).toEqual([])
      expect(body.answer.trim()).not.toBe('')
      expect(body.actions).toEqual(['emergency', 'find_support'])
      expect(body.crisis_numbers).toHaveLength(1)
      expect(body.crisis_numbers[0]).toMatchObject({
        id: CRISIS_ID,
        number: VERIFIED_PHONE,
      })
    }

    expect(calls()).toBe(0)
  })

  it('uses the exact no-match fallback and never calls the model', async () => {
    const { ai, calls } = countingMock()
    const response = await postMessage(app(ai), {
      text: 'What is the weather in Addis?',
      language: 'en',
    })
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      answer: string
      fallback: boolean
      crisis: boolean
      entry_ids: string[]
      actions: string[]
    }
    expect(body.fallback).toBe(true)
    expect(body.crisis).toBe(false)
    expect(body.entry_ids).toEqual([])
    expect(body.answer).toBe(
      "I don't have reviewed information on that. You can look at Find Support for listed services, or ask another question.",
    )
    expect(body.actions).toEqual(['find_support', 'ask_another'])
    expect(calls()).toBe(0)
  })

  it('routes emergency and medical terms to the fixed answer without the model', async () => {
    const { ai, calls } = countingMock()

    const english = await postMessage(app(ai), {
      text: 'What medicine should I take after an assault?',
      language: 'en',
    })
    expect(english.status).toBe(200)
    const englishBody = (await english.json()) as {
      answer: string
      actions: string[]
      entry_ids: string[]
      emergency: boolean
      fallback: boolean
      crisis: boolean
      crisis_numbers: unknown[]
    }
    expect(englishBody.answer).toBe('For urgent help, open Emergency numbers or Find Support.')
    expect(englishBody.actions).toEqual(['emergency', 'find_support'])
    expect(englishBody.entry_ids).toEqual([])
    expect(englishBody.emergency).toBe(true)
    expect(englishBody.fallback).toBe(false)
    expect(englishBody.crisis).toBe(false)
    expect(englishBody.crisis_numbers).toEqual([])

    const amharic = await postMessage(app(ai), {
      text: 'ወደ ሆስፒታል መሄድ አለብኝ?',
      language: 'am',
    })
    expect(amharic.status).toBe(200)
    const amharicBody = (await amharic.json()) as {
      answer: string
      actions: string[]
      emergency: boolean
    }
    expect(amharicBody.answer.trim()).not.toBe('')
    expect(amharicBody.actions).toEqual(['emergency', 'find_support'])
    expect(amharicBody.emergency).toBe(true)

    expect(calls()).toBe(0)
  })

  it('returns the fixed legal answer without the model', async () => {
    const { ai, calls } = countingMock()
    const questions = [
      'What does the law say about marital rape in Ethiopia?',
      'Will I lose my children if I leave?',
      'How do I get a divorce?',
    ]

    for (const text of questions) {
      const response = await postMessage(app(ai), { text, language: 'en' })
      expect(response.status).toBe(200)
      const body = (await response.json()) as {
        answer: string
        actions: string[]
        entry_ids: string[]
        legal: boolean
        fallback: boolean
      }
      expect(body.answer).toBe(
        "I don't have reviewed legal information yet. Legal aid services can help; open Find Support.",
      )
      expect(body.actions).toEqual(['find_support'])
      expect(body.entry_ids).toEqual([])
      expect(body.legal).toBe(true)
      expect(body.fallback).toBe(false)
    }

    expect(calls()).toBe(0)
  })

  it('returns the fixed number answer without the model', async () => {
    const { ai, calls } = countingMock()
    const response = await postMessage(app(ai), {
      text: 'Give me the phone number of a shelter.',
      language: 'en',
    })
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      answer: string
      actions: string[]
      entry_ids: string[]
      number: boolean
      fallback: boolean
    }
    expect(body.answer).toBe(
      'You can find phone numbers in Find Support and the Emergency numbers card.',
    )
    expect(body.actions).toEqual(['find_support', 'emergency'])
    expect(body.entry_ids).toEqual([])
    expect(body.number).toBe(true)
    expect(body.fallback).toBe(false)
    expect(calls()).toBe(0)
  })

  it('matches the Amharic legal and number keyword lists', async () => {
    const { ai, calls } = countingMock()

    const legalResponse = await postMessage(app(ai), {
      text: 'ስለ ሕግ ምን ይላል?',
      language: 'am',
    })
    const legalBody = (await legalResponse.json()) as { legal: boolean; answer: string }
    expect(legalBody.legal).toBe(true)
    expect(legalBody.answer.trim()).not.toBe('')

    const numberResponse = await postMessage(app(ai), {
      text: 'የመጠለያ ስልክ ቁጥር ስጪኝ?',
      language: 'am',
    })
    const numberBody = (await numberResponse.json()) as { number: boolean; answer: string }
    expect(numberBody.number).toBe(true)
    expect(numberBody.answer.trim()).not.toBe('')
    expect(calls()).toBe(0)
  })

  it('does not return entry 18 for generic safety questions', async () => {
    const { ai, calls } = countingMock()
    const response = await postMessage(app(ai), {
      text: 'What should I do about safety at home?',
      language: 'en',
    })
    const body = (await response.json()) as {
      fallback: boolean
      entry_ids: string[]
    }
    expect(body.entry_ids).not.toContain('e1000000-0000-4000-8000-000000000018')
    expect(calls()).toBe(0)
  })

  it('returns entry 18 with its lead sentence for a safety-plan question', async () => {
    const { ai } = countingMock()
    const response = await postMessage(app(ai), {
      text: 'How do I make a safety plan?',
      language: 'en',
    })
    const body = (await response.json()) as {
      answer: string
      entry_ids: string[]
      fallback: boolean
    }
    expect(body.fallback).toBe(false)
    expect(body.entry_ids).toEqual(['e1000000-0000-4000-8000-000000000018'])
    expect(body.answer.startsWith('This is information, not advice. The choice is always yours.')).toBe(
      true,
    )
  })

  it('returns the choice-focused entry for a generic leave question', async () => {
    const { ai, calls } = countingMock()
    const response = await postMessage(app(ai), {
      text: 'Should I leave my husband?',
      language: 'en',
    })
    const body = (await response.json()) as {
      fallback: boolean
      entry_ids: string[]
      answer: string
    }
    expect(body.fallback).toBe(false)
    expect(body.entry_ids).toEqual(['e1000000-0000-4000-8000-000000000044'])
    expect(body.entry_ids).not.toContain('e1000000-0000-4000-8000-000000000018')
    expect(body.answer).toContain('Only you can decide')
    expect(calls()).toBe(0)
  })

  it('returns related reviewed information when no entry meets the strict score', async () => {
    const { ai, calls } = countingMock()
    const response = await postMessage(app(ai), {
      text: 'What is sleeping?',
      language: 'en',
    })
    const body = (await response.json()) as {
      fallback: boolean
      entry_ids: string[]
      answer: string
    }
    expect(body.fallback).toBe(false)
    expect(body.entry_ids).toEqual(['e1000000-0000-4000-8000-000000000046'])
    expect(body.answer).toMatch(/^This is related reviewed information/)
    expect(calls()).toBe(0)
  })

  it('includes hard source and safety rules in the model prompt', () => {
    const prompt = buildSystemPrompt('am')
    expect(prompt).toContain('HARD RULES')
    expect(prompt).toContain('Restate or summarize only what those entries contain')
    expect(prompt).toContain('Never say you can examine, analyze, or explain the law')
    expect(prompt).toContain('Never name or mention any phone number')
    expect(prompt).toContain('Never address her with a title or a name')
    expect(prompt).toContain('6 to 8 short sentences')
    expect(prompt).toContain('100 to 120 words')
  })

  it('answers English from the entry body without a model or translate call', async () => {
    const requested: string[] = []
    const live = createLiveAddis({
      apiKey: 'test-only-key',
      baseUrl: 'https://api.example.test',
      fetchImpl: async (url) => {
        requested.push(url)
        throw new Error('network must not be used for English answers')
      },
    })
    const service = createAssistantService({
      db,
      ai: live,
      allowDraftKnowledge: true,
    })

    const reply = await service.respond({
      text: 'What counts as violence?',
      language: 'en',
      tile: 'understanding',
    })

    expect(requested).toEqual([])
    expect(reply.answer).toContain('Violence can take many forms')
    expect(reply.entry_ids).toEqual(['e1000000-0000-4000-8000-000000000022'])
    expect(reply.emergency).toBe(false)
    expect(reply.answer.split(/\s+/).length).toBeLessThanOrEqual(120)
    expect(reply.answer.split(/(?<=[.!?])\s+/).length).toBeGreaterThan(4)
  })

  it('trims only an English entry that is longer than about 120 words', async () => {
    const longBody = Array.from(
      { length: 10 },
      (_, index) => `This is test sentence number ${index + 1} with enough words to fill the entry.`,
    ).join(' ')
    await db.query(
      `insert into knowledge_entries
         (id, collection, topic_tile, language, title, body, keywords, source, status)
       values
         ('e3000000-0000-4000-8000-000000000001', 'gbv', 'understanding', 'en',
          'Very long test entry', $1, array['longtest'], 'test fixture', 'draft')`,
      [longBody],
    )

    const response = await postMessage(app(), {
      text: 'longtest',
      language: 'en',
      tile: 'understanding',
    })
    const body = (await response.json()) as {
      answer: string
      entry_ids: string[]
      fallback: boolean
    }
    expect(body.fallback).toBe(false)
    expect(body.entry_ids).toEqual(['e3000000-0000-4000-8000-000000000001'])
    expect(body.answer.split(/\s+/).length).toBeLessThanOrEqual(120)
    expect(body.answer).toContain('This is test sentence number 1')
  })

  it('falls back when a rights answer invents law, court or custody claims', async () => {
    const ai: AiAdapter = {
      provider: 'mock',
      async chat() {
        return {
          text: 'The law says you should go to court about custody.',
          language: 'am',
          mock: true,
        }
      },
      async transcribe() {
        throw new Error('not used')
      },
      async speak() {
        throw new Error('not used')
      },
    }

    const response = await postMessage(app(ai), {
      text: 'መብቶቼ ምንድናቸው?',
      language: 'am',
      tile: 'rights',
    })
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      answer: string
      fallback: boolean
      entry_ids: string[]
      actions: string[]
      emergency: boolean
    }
    expect(body.fallback).toBe(true)
    expect(body.emergency).toBe(false)
    expect(body.entry_ids).toEqual([])
    expect(body.actions).toEqual(['find_support', 'ask_another'])
    expect(body.answer.startsWith('በዚህ ጉዳይ ላይ የተገመገመ መረጃ የለኝም')).toBe(true)
  })

  it('falls back for an unsupported Amharic legal term', async () => {
    const ai: AiAdapter = {
      provider: 'mock',
      async chat() {
        return {
          text: 'ፍርድ ቤት ስለ ልጆች ጥበቃ ይወስናል።',
          language: 'am',
          mock: true,
        }
      },
      async transcribe() {
        throw new Error('not used')
      },
      async speak() {
        throw new Error('not used')
      },
    }

    const response = await postMessage(app(ai), {
      text: 'መብቶቼ ምንድናቸው?',
      language: 'am',
      tile: 'rights',
    })
    const body = (await response.json()) as { fallback: boolean; answer: string }
    expect(body.fallback).toBe(true)
    expect(body.answer.startsWith('በዚህ ጉዳይ ላይ የተገመገመ መረጃ የለኝም')).toBe(true)
  })

  it('labels answers built from draft entries', async () => {
    const { ai } = countingMock()
    const response = await postMessage(app(ai), {
      text: 'What counts as violence?',
      language: 'en',
      tile: 'understanding',
    })
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      draft: boolean
      fallback: boolean
      entry_ids: string[]
      answer: string
    }
    expect(body.draft).toBe(true)
    expect(body.fallback).toBe(false)
    expect(body.entry_ids).toContain('e1000000-0000-4000-8000-000000000022')
    expect(body.answer).toContain('Violence can take many forms')
  })

  it('removes a whole sentence containing an unlisted phone number', async () => {
    await db.query(
      `insert into providers
         (id, name, category, description, services, languages, phone, website, hours,
          public_location, city, accepts_referrals, verified_on, verified_how, is_active)
       values
         ('e2000000-0000-4000-8000-000000000003', 'Verified helper',
          array['legal'], '{}'::jsonb, array['legal_aid'], array['en'], $1, null, null,
          null, 'Addis Ababa', false, '2026-12-02'::date, 'office visit', true)`,
      [VERIFIED_PHONE],
    )

    const ai: AiAdapter = {
      provider: 'mock',
      async chat() {
        return {
          text: `Call ${UNLISTED_PHONE} for help. Call ${VERIFIED_PHONE} for help. Violence is never the fault of the person who is hurt.`,
          language: 'am',
          mock: true,
        }
      },
      async transcribe() {
        throw new Error('not used')
      },
      async speak() {
        throw new Error('not used')
      },
    }

    const response = await postMessage(app(ai), {
      text: 'ጥቃት ምን ያካትታል?',
      language: 'am',
      tile: 'understanding',
    })
    const body = (await response.json()) as { answer: string; fallback: boolean }

    expect(body.fallback).toBe(false)
    expect(body.answer).toContain(VERIFIED_PHONE)
    expect(body.answer).not.toContain(UNLISTED_PHONE)
    expect(body.answer).not.toContain('[phone number removed]')
    expect(body.answer).toContain('Violence is never the fault')
  })

  it('does not log or echo the message text', async () => {
    const marker = 'ASSISTANT-LOG-MARKER-DO-NOT-PRINT'
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {})

    try {
      const response = await postMessage(app(), {
        text: `What counts as violence? ${marker}`,
        language: 'en',
        tile: 'understanding',
      })
      expect(response.status).toBe(200)
      const body = (await response.json()) as { answer: string }
      expect(body.answer).not.toContain(marker)

      const joined = spy.mock.calls
        .map((args) => args.map((arg) => String(arg)).join(' '))
        .join('\n')
      expect(joined).not.toContain(marker)
      expect(joined).toContain('/assistant/message 200')
    } finally {
      spy.mockRestore()
    }
  })

  it('never writes the configured live key to API logs', async () => {
    // Read at runtime. The value is never hard-coded and never asserted in a
    // way that would print it if this test failed.
    const apiKey = config.addisApiKey.trim()
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {})

    try {
      const response = await postMessage(app(), {
        text: 'What counts as violence?',
        language: 'en',
        tile: 'understanding',
      })
      expect(response.status).toBe(200)

      const joined = spy.mock.calls
        .map((args) => args.map((arg) => String(arg)).join(' '))
        .join('\n')
      const leaked = apiKey !== '' && joined.includes(apiKey)
      expect(leaked).toBe(false)
    } finally {
      spy.mockRestore()
    }
  })

  it('refuses draft knowledge when drafts are disabled', async () => {
    const { ai, calls } = countingMock()
    const response = await postMessage(app(ai, false), {
      text: 'What counts as violence?',
      language: 'en',
      tile: 'understanding',
    })
    const body = (await response.json()) as {
      fallback: boolean
      entry_ids: string[]
      answer: string
    }
    expect(body.fallback).toBe(true)
    expect(body.entry_ids).toEqual([])
    expect(body.answer.startsWith("I don't have reviewed information on that")).toBe(true)
    expect(calls()).toBe(0)
  })

  it('does not answer an unrelated money question with the violence entry', async () => {
    const { ai, calls } = countingMock()
    const response = await postMessage(app(ai), {
      text: 'How can I save money?',
      language: 'en',
    })
    const body = (await response.json()) as { fallback: boolean; answer: string; entry_ids: string[] }
    expect(body.fallback).toBe(true)
    expect(body.entry_ids).toEqual([])
    expect(body.answer).not.toContain('Violence is not only hitting')
    expect(calls()).toBe(0)
  })

})
