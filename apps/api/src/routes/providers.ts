import { Hono } from 'hono'
import type { Db } from '../db.js'
import { listProviders } from '../report/store.js'

const LANGUAGES = new Set(['am', 'en', 'om', 'ti'])

/**
 * A number is confirmed when it has a logged-call record (verified_how).
 * No confirmation date is stored, so the date is not part of the gate.
 */
function verified(row: { verified_how: string | null }): boolean {
  return row.verified_how !== null && row.verified_how.trim() !== ''
}

export function createProviderRoutes(db: Db): Hono {
  const routes = new Hono()

  routes.get('/', async (c) => {
    const category = c.req.query('category')?.trim()
    const lang = c.req.query('lang')?.trim()
    const crisisCardRaw = c.req.query('crisis_card')?.trim()

    if (lang !== undefined && lang !== '' && !LANGUAGES.has(lang)) {
      return c.json(
        { error: 'invalid_language', message: 'Choose one of am, en, om or ti.' },
        400,
      )
    }

    if (
      crisisCardRaw !== undefined &&
      crisisCardRaw !== '' &&
      crisisCardRaw !== '1' &&
      crisisCardRaw !== 'true'
    ) {
      return c.json(
        { error: 'invalid_crisis_card', message: 'Use crisis_card=1 to read crisis numbers.' },
        400,
      )
    }
    const crisisCard = crisisCardRaw === '1' || crisisCardRaw === 'true'

    const rows = await listProviders(db, category || undefined, lang || undefined, {
      crisisCard,
    })

    return c.json({
      providers: rows.map((row) => {
        const description = row.description ?? {}
        const isVerified = verified(row)
        const isShelter = Array.isArray(row.category) && row.category.includes('protection')
        return {
          id: row.id,
          name: row.name,
          category: row.category,
          description,
          description_text: lang ? (description[lang] ?? description.en ?? null) : null,
          services: row.services ?? [],
          languages: row.languages ?? [],
          // HARD RULE: no phone leaves the API without a logged-call record.
          phone: isVerified ? row.phone : null,
          website: row.website,
          hours: row.hours,
          // Shelters never expose an address, only a referral contact.
          public_location: isShelter ? null : row.public_location,
          city: row.city,
          accepts_referrals: row.accepts_referrals,
          crisis_card: row.crisis_card,
          verified: isVerified,
          verified_on: row.verified_on,
          verified_how: row.verified_how,
        }
      }),
    })
  })

  return routes
}
