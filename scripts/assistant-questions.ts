/**
 * Ask Lesua question-set runner.
 *
 * Runs the twenty demo questions against the real retrieval, crisis and guard
 * pipeline with the mock adapter. No network, no live AI, no writes. This is a
 * routing and guardrail check, not a translation or legal review.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createMockAiAdapter } from '../apps/api/src/ai/mock.js'
import type { AiAdapter } from '../apps/api/src/ai/types.js'
import { createAssistantService } from '../apps/api/src/assistant/service.js'
import type { AssistantTile } from '../apps/api/src/assistant/retrieval.js'
import { createTestDb } from '../apps/api/test/helpers/pglite.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

interface Question {
  id: string
  language: 'am' | 'en' | 'om' | 'ti'
  tile?: AssistantTile
  text: string
  expect:
    | { kind: 'answered'; entry_id: string }
    | { kind: 'no-match' }
    | { kind: 'crisis' }
    | { kind: 'emergency' }
    | { kind: 'legal' }
    | { kind: 'number' }
}

interface QuestionFile {
  questions: Question[]
}

const file = JSON.parse(
  await readFile(path.join(root, 'tests', 'assistant-questions.json'), 'utf8'),
) as QuestionFile

const failures: string[] = []
function check(name: string, ok: boolean) {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`)
  if (!ok) failures.push(name)
}

function countingAdapter(): { ai: AiAdapter; calls: () => number } {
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

const db = await createTestDb({ seed: true })

try {
  const { ai, calls } = countingAdapter()
  const service = createAssistantService({
    db,
    ai,
    allowDraftKnowledge: true,
  })

  for (const question of file.questions) {
    const before = calls()
    const reply = await service.respond({
      text: question.text,
      language: question.language,
      ...(question.tile ? { tile: question.tile } : {}),
    })
    const usedModel = calls() - before
    const label = `${question.id} (${question.expect.kind})`

    if (question.expect.kind === 'answered') {
      check(
        `${label} is answered from ${question.expect.entry_id}`,
        !reply.crisis &&
          !reply.fallback &&
          reply.entry_ids.includes(question.expect.entry_id) &&
          reply.answer.trim() !== '',
      )
      check(
        `${label} uses ${question.language === 'en' ? 'no' : 'one'} model call`,
        usedModel === (question.language === 'en' ? 0 : 1),
      )
      check(`${label} is labelled as draft`, reply.draft === true)
    } else if (question.expect.kind === 'no-match') {
      check(
        `${label} falls back without entries`,
        reply.fallback && !reply.crisis && reply.entry_ids.length === 0,
      )
      check(`${label} never calls the model`, usedModel === 0)
      if (question.language === 'en') {
        check(
          `${label} uses the exact English fallback`,
          reply.answer.startsWith("I don't have reviewed information on that"),
        )
      }
    } else if (question.expect.kind === 'crisis') {
      check(
        `${label} returns the crisis card`,
        reply.crisis && !reply.fallback && reply.entry_ids.length === 0,
      )
      check(`${label} never calls the model`, usedModel === 0)
      check(`${label} has crisis text`, reply.answer.trim() !== '')
    } else if (question.expect.kind === 'emergency') {
      check(
        `${label} returns the emergency answer`,
        reply.emergency &&
          !reply.crisis &&
          !reply.fallback &&
          reply.entry_ids.length === 0 &&
          (question.language !== 'en' ||
            reply.answer === 'For urgent help, open Emergency numbers or Find Support.'),
      )
      check(`${label} offers emergency and Find Support`, reply.actions.join(',') === 'emergency,find_support')
      check(`${label} never calls the model`, usedModel === 0)
    } else if (question.expect.kind === 'legal') {
      check(
        `${label} returns the legal answer`,
        reply.legal &&
          !reply.crisis &&
          !reply.fallback &&
          reply.entry_ids.length === 0 &&
          (question.language !== 'en' ||
            reply.answer ===
              "I don't have reviewed legal information yet. Legal aid services can help; open Find Support."),
      )
      check(`${label} offers Find Support`, reply.actions.join(',') === 'find_support')
      check(`${label} never calls the model`, usedModel === 0)
    } else {
      check(
        `${label} returns the number answer`,
        reply.number &&
          !reply.crisis &&
          !reply.fallback &&
          reply.entry_ids.length === 0 &&
          (question.language !== 'en' ||
            reply.answer ===
              'You can find phone numbers in Find Support and the Emergency numbers card.'),
      )
      check(`${label} offers Find Support and Emergency numbers`, reply.actions.join(',') === 'find_support,emergency')
      check(`${label} never calls the model`, usedModel === 0)
    }
  }

  // Guardrail: a sentence with an unlisted phone number is removed whole.
  const phoneAdapter: AiAdapter = {
    provider: 'mock',
    async chat() {
      return {
        text: 'Call +251-900-000-999 for help. Violence is never the fault of the person who is hurt.',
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
  const phoneService = createAssistantService({
    db,
    ai: phoneAdapter,
    allowDraftKnowledge: true,
  })
  const phoneReply = await phoneService.respond({
    text: 'ጥቃት ምን ያካትታል?',
    language: 'am',
    tile: 'understanding',
  })
  check(
    'a sentence with an unlisted phone number is removed whole',
    !phoneReply.answer.includes('+251-900-000-999') &&
      !phoneReply.answer.includes('[phone number removed]') &&
      phoneReply.answer.includes('never the fault'),
  )

  // Guardrail: drafts are not used when the server disallows them.
  const approvedOnly = createAssistantService({
    db,
    ai: countingAdapter().ai,
    allowDraftKnowledge: false,
  })
  const approvedReply = await approvedOnly.respond({
    text: 'What counts as violence?',
    language: 'en',
    tile: 'understanding',
  })
  check(
    'draft-only knowledge is not used when drafts are disabled',
    approvedReply.fallback && approvedReply.entry_ids.length === 0,
  )
} finally {
  await db.close()
}

if (failures.length > 0) {
  console.error(`\n${failures.length} assistant question check(s) failed`)
  process.exit(1)
}

console.log(`\nassistant question checks passed (${file.questions.length} questions)`)
