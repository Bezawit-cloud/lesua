import { Hono } from 'hono'
import type { AiAdapter, Language } from '../ai/types.js'
import type { Db } from '../db.js'
import {
  ASSISTANT_TILES,
  isAssistantTile,
  type AssistantTile,
} from '../assistant/retrieval.js'
import { createAssistantService } from '../assistant/service.js'

const LANGUAGES = new Set<Language>(['am', 'en', 'om', 'ti'])
const MAX_TEXT_CHARS = 2000

export interface AssistantRouteOptions {
  db: Db
  ai: AiAdapter
  allowDraftKnowledge: boolean
}

function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && LANGUAGES.has(value as Language)
}

/**
 * POST /assistant/message
 *
 * Body: { text, tile?, language }. The route accepts no report fields, writes
 * nothing and logs nothing. Message text is held only for the request.
 */
export function createAssistantRoutes(options: AssistantRouteOptions): Hono {
  const routes = new Hono()
  const service = createAssistantService(options)

  routes.post('/message', async (c) => {
    let raw: unknown
    try {
      raw = await c.req.json()
    } catch {
      raw = null
    }
    if (typeof raw !== 'object' || raw === null) {
      return c.json(
        { error: 'invalid_message', message: 'Send JSON with a text field.' },
        400,
      )
    }
    const body = raw as Record<string, unknown>

    const text = typeof body.text === 'string' ? body.text.trim() : ''
    if (text === '') {
      return c.json({ error: 'invalid_message', message: 'A question is required.' }, 400)
    }
    if (text.length > MAX_TEXT_CHARS) {
      return c.json({ error: 'message_too_long', message: 'The question is too long.' }, 413)
    }

    const languageValue = body.language ?? 'am'
    if (!isLanguage(languageValue)) {
      return c.json(
        { error: 'invalid_language', message: 'Choose one of am, en, om or ti.' },
        400,
      )
    }

    const tileValue = body.tile
    let tile: AssistantTile | undefined
    if (tileValue !== undefined && tileValue !== null && tileValue !== '') {
      if (!isAssistantTile(tileValue)) {
        return c.json(
          {
            error: 'invalid_tile',
            message: `Choose one of ${ASSISTANT_TILES.join(', ')}.`,
          },
          400,
        )
      }
      tile = tileValue
    }

    try {
      const reply = await service.respond({
        text,
        language: languageValue,
        ...(tile ? { tile } : {}),
      })
      return c.json(reply)
    } catch {
      // Never echo an upstream message: it could contain request text.
      return c.json(
        { error: 'assistant_failed', message: 'Lesua could not answer that just now.' },
        502,
      )
    }
  })

  return routes
}
