import type { AiAdapter, Language } from '../ai/types.js'
import type { Db } from '../db.js'
import { listProviders, listVerifiedPhones } from '../report/store.js'
import { matchesCrisis } from './crisis.js'
import { matchesEmergency } from './emergency.js'
import { stripUnverifiedPhones, unsupportedLegalTerms } from './guard.js'
import { matchesLegal } from './legal.js'
import { matchesNumberQuestion } from './numberQuestion.js'
import { buildSystemPrompt } from './prompt.js'
import {
  listKnowledgeEntries,
  rankKnowledge,
  type AssistantTile,
  type KnowledgeEntry,
} from './retrieval.js'
import { assistantText } from './text.js'

export type AssistantAction =
  | 'find_support'
  | 'reporting'
  | 'emergency'
  | 'ask_another'

export interface AssistantRequest {
  text: string
  language: Language
  tile?: AssistantTile
}

export interface AssistantCrisisNumber {
  id: string
  label: string
  number: string
  verified_on: string | null
}

export interface AssistantReply {
  answer: string
  language: Language
  entry_ids: string[]
  actions: AssistantAction[]
  draft: boolean
  fallback: boolean
  crisis: boolean
  emergency: boolean
  legal: boolean
  number: boolean
  mock: boolean
  crisis_numbers: AssistantCrisisNumber[]
}

export interface AssistantServiceOptions {
  db: Db
  ai: AiAdapter
  allowDraftKnowledge: boolean
}

function chooseActions(
  tile: AssistantTile | undefined,
  crisis: boolean,
  fallback: boolean,
): AssistantAction[] {
  if (crisis) return ['emergency', 'find_support']
  if (fallback) return ['find_support', 'ask_another']
  if (tile === 'reporting') return ['reporting', 'find_support']
  if (tile === 'finding_help' || tile === 'supporting') {
    return ['find_support', 'ask_another']
  }
  return ['ask_another', 'find_support']
}

/** Keep normal answers under about 120 words without cutting short entries. */
const MAX_ANSWER_WORDS = 120

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter((word) => word !== '').length
}

function trimLongAnswer(text: string, maxWords = MAX_ANSWER_WORDS): string {
  const trimmed = text.trim()
  if (trimmed === '' || countWords(trimmed) <= maxWords) return trimmed

  const sentences = trimmed.match(/[^.!?።]+[.!?።]?/g) ?? [trimmed]
  const kept: string[] = []
  let used = 0

  for (const sentence of sentences) {
    const next = sentence.trim()
    if (next === '') continue
    const words = countWords(next)
    if (kept.length > 0 && used + words > maxWords) break
    if (kept.length === 0 && words > maxWords) {
      return next.split(/\s+/).slice(0, maxWords).join(' ')
    }
    kept.push(next)
    used += words
  }

  return kept.join(' ').trim()
}

function entryText(entries: KnowledgeEntry[]): string {
  return entries.map((entry) => `${entry.title}\n${entry.body}`).join('\n')
}

function touchesRightsOrLaw(entries: KnowledgeEntry[]): boolean {
  return entries.some(
    (entry) =>
      entry.topic_tile === 'rights' ||
      entry.collection === 'legal' ||
      entry.collection === 'rights',
  )
}

async function crisisNumbers(db: Db): Promise<AssistantCrisisNumber[]> {
  try {
    const rows = await listProviders(db, undefined, undefined, { crisisCard: true })
    return rows
      .filter((row) => row.phone !== null)
      .map((row) => ({
        id: row.id,
        label: row.name,
        number: row.phone as string,
        verified_on: row.verified_on,
      }))
  } catch {
    // The crisis text and emergency action still work without a directory read.
    return []
  }
}

export interface AssistantService {
  respond(input: AssistantRequest): Promise<AssistantReply>
}

/**
 * Ask Lesua's server-side pipeline.
 *
 * Order matters: crisis phrases are checked before retrieval or the model; a
 * no-match answer never calls the model; only then is the adapter asked. The
 * reply is post-filtered so no unverified phone number can leave the API.
 *
 * This service receives no report data and performs no writes. It never logs
 * and never stores message text.
 */
export function createAssistantService(options: AssistantServiceOptions): AssistantService {
  const { db, ai, allowDraftKnowledge } = options

  return {
    async respond(input: AssistantRequest): Promise<AssistantReply> {
      const language = input.language
      const mockMode = ai.provider === 'mock'

      if (matchesCrisis(input.text)) {
        return {
          answer: assistantText(language).crisis,
          language,
          entry_ids: [],
          actions: chooseActions(input.tile, true, false),
          draft: false,
          fallback: false,
          crisis: true,
          emergency: false,
          legal: false,
          number: false,
          mock: mockMode,
          crisis_numbers: await crisisNumbers(db),
        }
      }

      if (matchesEmergency(input.text)) {
        return {
          answer: assistantText(language).emergency,
          language,
          entry_ids: [],
          actions: ['emergency', 'find_support'],
          draft: false,
          fallback: false,
          crisis: false,
          emergency: true,
          legal: false,
          number: false,
          mock: mockMode,
          crisis_numbers: [],
        }
      }

      if (matchesLegal(input.text)) {
        return {
          answer: assistantText(language).legal,
          language,
          entry_ids: [],
          actions: ['find_support'],
          draft: false,
          fallback: false,
          crisis: false,
          emergency: false,
          legal: true,
          number: false,
          mock: mockMode,
          crisis_numbers: [],
        }
      }

      if (matchesNumberQuestion(input.text)) {
        return {
          answer: assistantText(language).number,
          language,
          entry_ids: [],
          actions: ['find_support', 'emergency'],
          draft: false,
          fallback: false,
          crisis: false,
          emergency: false,
          legal: false,
          number: true,
          mock: mockMode,
          crisis_numbers: [],
        }
      }

      const entries = await listKnowledgeEntries(db, {
        language,
        ...(input.tile ? { tile: input.tile } : {}),
        allowDraftKnowledge,
      })
      const ranked = rankKnowledge(entries, input.text, 3)

      if (ranked.length === 0) {
        // Second tier: if there is any lexical overlap, return the closest
        // reviewed entry instead of a bare no-match. The lead sentence makes
        // clear that it is related information, not a direct answer.
        const weak = rankKnowledge(entries, input.text, 1, 1)
        if (weak.length > 0) {
          const entry = weak[0].entry
          const body = entry.body.trim()
          const lead =
            language === 'am'
              ? 'ይህ ተዛማጅ የተገመገመ መረጃ ነው፤ ለጥያቄሽ ቀጥተኛ መልስ ላይሆን ይችላል።'
              : 'This is related reviewed information; it may not directly answer your exact question.'
          const verifiedPhones = await listVerifiedPhones(db)
          const relatedAnswer = stripUnverifiedPhones(
            trimLongAnswer(`${lead} ${body}`),
            verifiedPhones,
          )
          if (
            relatedAnswer !== '' &&
            !(
              touchesRightsOrLaw([entry]) &&
              unsupportedLegalTerms(relatedAnswer, entryText([entry])).length > 0
            )
          ) {
            return {
              answer: relatedAnswer,
              language,
              entry_ids: [entry.id],
              actions: chooseActions(input.tile, false, false),
              draft: entry.status !== 'approved',
              fallback: false,
              crisis: false,
              emergency: false,
              legal: false,
              number: false,
              mock: mockMode,
              crisis_numbers: [],
            }
          }
        }

        return {
          answer: assistantText(language).noMatch,
          language,
          entry_ids: [],
          actions: chooseActions(input.tile, false, true),
          draft: false,
          fallback: true,
          crisis: false,
          emergency: false,
          legal: false,
          number: false,
          mock: mockMode,
          crisis_numbers: [],
        }
      }

      const selected: KnowledgeEntry[] = ranked.map((item) => item.entry)
      let used: KnowledgeEntry[]
      let answer: string
      let answerMock: boolean

      if (language === 'en') {
        // English is grounded in the seeded entry body. No model call and no
        // translation call are made for English answers.
        used = [selected[0]]
        answer = trimLongAnswer(used[0].body.trim())
        answerMock = mockMode
      } else {
        const result = await ai.chat({
          messages: [{ role: 'user', content: input.text }],
          language,
          system: buildSystemPrompt(language),
          knowledge: selected.map((entry) => ({
            id: entry.id,
            title: entry.title,
            body: entry.body,
          })),
        })
        used = selected
        answer = result.text.trim()
        answerMock = result.mock
      }

      const verifiedPhones = await listVerifiedPhones(db)
      answer = stripUnverifiedPhones(answer, verifiedPhones)

      const fallback = (): AssistantReply => ({
        answer: assistantText(language).noMatch,
        language,
        entry_ids: [],
        actions: chooseActions(input.tile, false, true),
        draft: false,
        fallback: true,
        crisis: false,
        emergency: false,
        legal: false,
        number: false,
        mock: answerMock,
        crisis_numbers: [],
      })

      if (answer === '') return fallback()

      // A rights/law entry may only use legal terms that the entry actually
      // contains. This catches model-invented law, court or custody claims.
      if (
        touchesRightsOrLaw(used) &&
        unsupportedLegalTerms(answer, entryText(used)).length > 0
      ) {
        return fallback()
      }

      return {
        answer,
        language,
        entry_ids: used.map((entry) => entry.id),
        actions: chooseActions(input.tile, false, false),
        // A single draft in the grounding set is enough to warn the reader.
        draft: used.some((entry) => entry.status !== 'approved'),
        fallback: false,
        crisis: false,
        emergency: false,
        legal: false,
        number: false,
        mock: answerMock,
        crisis_numbers: [],
      }
    },
  }
}
