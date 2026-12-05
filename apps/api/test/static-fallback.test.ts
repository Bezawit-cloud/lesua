import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createApp } from '../src/app.js'
import type { Db } from '../src/db.js'

const db = {
  query: async () => ({ rows: [], rowCount: 0 }),
  transaction: async () => {
    throw new Error('not used by the static routes')
  },
} as unknown as Db

let webDist: string

beforeAll(async () => {
  webDist = await mkdtemp(path.join(tmpdir(), 'leswa-static-'))
  await writeFile(
    path.join(webDist, 'index.html'),
    '<!doctype html><script type="module" src="/assets/first.js"></script>',
  )
})

afterAll(async () => {
  await rm(webDist, { recursive: true, force: true })
})

describe('SPA fallback', () => {
  it('serves the current index.html after a rebuild and never HTML for a missing asset', async () => {
    const app = createApp({
      db,
      webDist,
      reportKey: Buffer.alloc(32, 5),
      rateLimit: false,
    })

    const first = await app.request('/admin')
    expect(first.status).toBe(200)
    expect(first.headers.get('content-type')).toContain('text/html')
    expect(await first.text()).toContain('/assets/first.js')

    // A rebuild replaces the hashed asset name. The server must not keep the
    // HTML it read at startup.
    await writeFile(
      path.join(webDist, 'index.html'),
      '<!doctype html><script type="module" src="/assets/second.js"></script>',
    )
    const second = await app.request('/admin')
    expect(second.status).toBe(200)
    expect(second.headers.get('cache-control')).toContain('no-store')
    expect(await second.text()).toContain('/assets/second.js')

    const missing = await app.request('/assets/first.js')
    expect(missing.status).toBe(404)
    expect(missing.headers.get('content-type') ?? '').not.toContain('text/html')
  })
})
