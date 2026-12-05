import { Hono } from 'hono'
import type { Db } from '../db.js'
import { readJsonBody } from '../http.js'
import { extractPhoneCandidates } from '../assistant/guard.js'
import { CATEGORIES } from '../opportunities/store.js'
import { createSubmission, getSubmissionStatuses } from '../opportunities/submissions.js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DATE = /^\d{4}-\d{2}-\d{2}$/
const LANGUAGES = new Set(['am', 'en', 'om', 'ti'])
const MAX_IDS = 20

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function validDate(value: string): boolean {
  if (!DATE.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

function hasPhone(texts: readonly string[]): boolean {
  return texts.some((value) => extractPhoneCandidates(value).length > 0)
}

export function createOpportunitySubmissionRoutes(db: Db): Hono {
  const routes = new Hono()

  routes.post('/opportunity-submissions', async (c) => {
    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    if (typeof json.body !== 'object' || json.body === null || Array.isArray(json.body)) {
      return c.json(
        { error: 'invalid_submission', message: 'Send the opportunity details.' },
        400,
      )
    }
    const record = json.body as Record<string, unknown>

    const title = text(record.title)
    const organization = text(record.organization)
    const category = text(record.category)
    const description = text(record.description)
    const applyUrl = text(record.apply_url)
    const location = text(record.location)
    const extraInfo = text(record.extra_info)
    const deadlineRaw = text(record.deadline)
    const rawLanguage = text(record.language) || 'am'

    if (
      title === '' ||
      title.length > 200 ||
      organization === '' ||
      organization.length > 200 ||
      description === '' ||
      description.length > 3000 ||
      location.length > 200 ||
      extraInfo.length > 2000 ||
      applyUrl.length > 500
    ) {
      return c.json(
        { error: 'invalid_submission', message: 'Check the title, organization and description.' },
        400,
      )
    }
    if (!(CATEGORIES as readonly string[]).includes(category)) {
      return c.json({ error: 'invalid_category', message: 'Choose a category.' }, 400)
    }
    if (!LANGUAGES.has(rawLanguage)) {
      return c.json({ error: 'invalid_language', message: 'Choose a supported language.' }, 400)
    }
    const language = rawLanguage === 'am' ? 'am' : 'en'

    if (deadlineRaw !== '' && !validDate(deadlineRaw)) {
      return c.json({ error: 'invalid_deadline', message: 'Use a valid date.' }, 400)
    }
    if (applyUrl.includes('://') && !/^https?:\/\//i.test(applyUrl)) {
      return c.json({ error: 'invalid_link', message: 'Use an http or https link.' }, 400)
    }
    if (hasPhone([title, organization, description, location, extraInfo, applyUrl])) {
      return c.json(
        { error: 'phone_not_allowed', message: 'Remove phone numbers before sending.' },
        400,
      )
    }

    const id = await createSubmission(db, {
      category,
      title,
      organization,
      description,
      apply_url: applyUrl,
      deadline: deadlineRaw === '' ? null : deadlineRaw,
      location,
      extra_info: extraInfo,
      language,
    })

    // The submission is pending. Nothing is written to opportunities here.
    return c.json({ ok: true, id }, 201)
  })

  routes.get('/opportunity-submissions/status', async (c) => {
    const raw = c.req.query('ids') ?? ''
    if (raw.trim() === '') return c.json({ submissions: [] })

    const ids = [...new Set(raw.split(',').map((value) => value.trim()).filter(Boolean))]
    if (ids.length > MAX_IDS) {
      return c.json({ error: 'too_many_ids', message: 'Ask for fewer submissions.' }, 400)
    }
    if (ids.some((id) => !UUID.test(id))) {
      return c.json({ error: 'invalid_ids', message: 'Send valid submission ids.' }, 400)
    }

    const submissions = await getSubmissionStatuses(db, ids)
    return c.json({ submissions })
  })

  return routes
}
