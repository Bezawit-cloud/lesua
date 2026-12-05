/**
 * Manual UI server for browser testing with the configured AI provider.
 *
 * Unlike scripts/e2e-server.ts, this does not force mock mode. It uses the
 * normal adapter selection from .env. Tests never import this server.
 *
 * Run: npm run build && npm run dev:ui-live
 * Then open: http://localhost:4174/?demo=full
 */
import path from 'node:path'
import { serve } from '@hono/node-server'
import { createApp } from '../apps/api/src/app.js'
import { createAiAdapter } from '../apps/api/src/ai/index.js'
import { createTestDb } from '../apps/api/test/helpers/pglite.js'
import { readFile } from 'node:fs/promises'
import { parseVerifiedProviderFile, upsertVerifiedProviders } from '../apps/api/src/providers/verified.js'

const PORT = Number.parseInt(process.env.UI_PORT ?? '4174', 10)

async function main() {
  const db = await createTestDb({ seed: true })
  // The confirmed contact records (db/providers.verified.json), as in the E2E server.
  await upsertVerifiedProviders(
    db,
    parseVerifiedProviderFile(JSON.parse(await readFile(path.resolve('db/providers.verified.json'), 'utf8'))),
  )
  const ai = createAiAdapter()
  const app = createApp({
    db,
    ai,
    webDist: path.resolve('apps/web/dist'),
    reportKey: Buffer.alloc(32, 47),
    rateLimit: false,
    allowDraftKnowledge: true,
  })

  const server = serve({ fetch: app.fetch, port: PORT }, () => {
    console.log(`UI: http://localhost:${PORT}/?demo=full`)
    console.log(`AI provider: ${ai.provider}`)
    console.log('Voice requires localhost or HTTPS. Do not use a plain HTTP LAN address.')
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
  console.error(`live UI server failed: ${error instanceof Error ? error.name : 'error'}`)
  process.exit(1)
})
