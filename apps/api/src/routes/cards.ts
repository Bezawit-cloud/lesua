import { Hono } from 'hono'
import type { Db } from '../db.js'
import { currentBinawkewCard, listBinawkewCards } from '../cards/store.js'

const LANGUAGES = new Set(['am', 'en', 'om', 'ti'])

function languageFrom(value: string | undefined): string | null {
  const language = value ?? 'am'
  return LANGUAGES.has(language) ? language : null
}

export function createCardRoutes(db: Db): Hono {
  const routes = new Hono()

  routes.get('/current', async (c) => {
    const language = languageFrom(c.req.query('lang'))
    if (!language) {
      return c.json({ error: 'invalid_language', message: 'Choose one of am, en, om or ti.' }, 400)
    }
    const card = await currentBinawkewCard(db, language)
    if (!card) return c.json({ error: 'not_found', message: 'No Binawkew card found.' }, 404)
    return c.json({ card })
  })

  routes.get('/', async (c) => {
    const language = languageFrom(c.req.query('lang'))
    if (!language) {
      return c.json({ error: 'invalid_language', message: 'Choose one of am, en, om or ti.' }, 400)
    }
    const cards = await listBinawkewCards(db, language)
    return c.json({ cards })
  })

  return routes
}
