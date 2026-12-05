import { Hono } from 'hono'
import type { Db } from '../db.js'
import { readJsonBody } from '../http.js'
import {
  CATEGORIES,
  EDUCATION_LEVELS,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  FLAG_REASONS,
  REMOTE_STATUSES,
  flagOpportunity,
  getOpportunity,
  listOpportunities,
} from '../opportunities/store.js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const LANGUAGES = new Set(['am', 'en', 'om', 'ti'])

const ENUMS = {
  category: CATEGORIES,
  remote: REMOTE_STATUSES,
  experience: EXPERIENCE_LEVELS,
  employment_type: EMPLOYMENT_TYPES,
  education: EDUCATION_LEVELS,
} as const

function invalidLanguage(value: string | undefined): boolean {
  return value !== undefined && value !== '' && !LANGUAGES.has(value)
}

function invalidEnum(value: string | undefined, allowed: readonly string[]): boolean {
  return value !== undefined && value !== '' && !allowed.includes(value)
}

function text(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

export function createOpportunityRoutes(db: Db): Hono {
  const routes = new Hono()

  routes.get('/', async (c) => {
    const lang = c.req.query('lang')
    if (invalidLanguage(lang)) {
      return c.json({ error: 'invalid_language', message: 'Choose one of am, en, om or ti.' }, 400)
    }

    for (const [name, allowed] of Object.entries(ENUMS)) {
      if (invalidEnum(c.req.query(name), allowed)) {
        return c.json(
          { error: 'invalid_filter', message: 'That filter value is not supported.' },
          400,
        )
      }
    }

    const opportunities = await listOpportunities(db, lang, {
      category: text(c.req.query('category')),
      q: text(c.req.query('q')),
      location: text(c.req.query('location')),
      remote: text(c.req.query('remote')),
      experience: text(c.req.query('experience')),
      employmentType: text(c.req.query('employment_type')),
      education: text(c.req.query('education')),
    })
    return c.json({ opportunities })
  })

  // Registered before the id route so the literal path is never read as an id.
  routes.post('/flag', async (c) => {
    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    const body = json.body
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return c.json(
        { error: 'invalid_flag', message: 'Send opportunity_id and reason.' },
        400,
      )
    }
    const record = body as Record<string, unknown>
    const opportunityId = record.opportunity_id
    const reason = record.reason
    if (
      typeof opportunityId !== 'string' ||
      !UUID.test(opportunityId) ||
      typeof reason !== 'string'
    ) {
      return c.json(
        { error: 'invalid_flag', message: 'Send opportunity_id and reason.' },
        400,
      )
    }

    const result = await flagOpportunity(db, opportunityId.toLowerCase(), reason)
    if (!result.ok) {
      if (result.error === 'invalid_reason') {
        return c.json(
          { error: 'invalid_reason', message: `Choose one of ${FLAG_REASONS.join(', ')}.` },
          400,
        )
      }
      return c.json({ error: 'not_found', message: 'That listing was not found.' }, 404)
    }

    // No reporter identity is stored or returned.
    return c.json({ ok: true }, 201)
  })

  routes.get('/:id', async (c) => {
    const id = c.req.param('id')
    if (!UUID.test(id)) {
      return c.json({ error: 'not_found', message: 'That listing was not found.' }, 404)
    }
    const lang = c.req.query('lang')
    if (invalidLanguage(lang)) {
      return c.json({ error: 'invalid_language', message: 'Choose one of am, en, om or ti.' }, 400)
    }
    const opportunity = await getOpportunity(db, id.toLowerCase(), lang)
    if (!opportunity) {
      return c.json({ error: 'not_found', message: 'That listing was not found.' }, 404)
    }
    return c.json({ opportunity })
  })

  return routes
}
