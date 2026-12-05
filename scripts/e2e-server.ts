import { readFile } from 'node:fs/promises'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import { serve } from '@hono/node-server'
import { createApp } from '../apps/api/src/app.js'
import { createMockAiAdapter } from '../apps/api/src/ai/mock.js'
import { createTestDb } from '../apps/api/test/helpers/pglite.js'
import {
  parseVerifiedProviderFile,
  upsertVerifiedProviders,
} from '../apps/api/src/providers/verified.js'

const PORT = 4173
export const E2E_ADMIN_EMAIL = 'admin@example.invalid'
export const E2E_ADMIN_PASSWORD = 'leswa-e2e-admin'

async function main() {
  const db = await createTestDb({ seed: true })

  // The confirmed contact records (db/providers.verified.json) belong in every
  // environment the directory and crisis card render from.
  try {
    const raw: unknown = JSON.parse(
      await readFile(path.resolve('db', 'providers.verified.json'), 'utf8'),
    )
    await upsertVerifiedProviders(db, parseVerifiedProviderFile(raw))
  } catch (error) {
    console.error("confirmed records not loaded:", error instanceof Error ? error.message : error)
    // The directory still renders; only the numbers would be missing.
  }
  const adminPasswordHash = await bcrypt.hash(E2E_ADMIN_PASSWORD, 4)

  const app = createApp({
    db,
    ai: createMockAiAdapter(),
    webDist: path.resolve('apps/web/dist'),
    reportKey: Buffer.alloc(32, 31),
    adminEmail: E2E_ADMIN_EMAIL,
    adminPasswordHash,
    adminSessionSecret: Buffer.alloc(32, 19),
    pinHashRounds: 4,
    rateLimit: false,
    // The demo relies on the starter drafts and always shows their label.
    allowDraftKnowledge: true,
  })

  const server = serve({ fetch: app.fetch, port: PORT }, () => {
    console.log(`e2e server on http://127.0.0.1:${PORT}`)
  })

  const shutdown = async () => {
    server.close()
    await db.close().catch(() => {})
    process.exit(0)
  }
  process.on('SIGTERM', shutdown)
  process.on('SIGINT', shutdown)
}

main().catch((error) => {
  console.error('e2e server failed', error)
  process.exit(1)
})
