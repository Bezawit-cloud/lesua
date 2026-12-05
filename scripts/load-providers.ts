import { config as loadDotenv } from 'dotenv'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { closeDb, createPgDb } from '../apps/api/src/db.js'
import {
  parseVerifiedProviderFile,
  upsertVerifiedProviders,
} from '../apps/api/src/providers/verified.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
loadDotenv({ path: path.join(root, '.env'), quiet: true })

const file = path.join(root, 'db', 'providers.verified.json')

let entries
try {
  const raw: unknown = JSON.parse(await readFile(file, 'utf8'))
  entries = parseVerifiedProviderFile(raw)
} catch (error) {
  // Validation errors name the entry and field only, never a phone number.
  console.error(`providers not loaded: ${error instanceof Error ? error.message : 'invalid file'}`)
  process.exit(1)
}

if (entries.length === 0) {
  console.log('providers.verified.json is empty; nothing to load')
  process.exit(0)
}

const db = createPgDb()
try {
  const count = await upsertVerifiedProviders(db, entries)
  console.log(`loaded ${count} verified provider(s)`)
} catch (error) {
  console.error(`providers not loaded: ${error instanceof Error ? error.name : 'database error'}`)
  process.exitCode = 1
} finally {
  await closeDb().catch(() => {})
}
