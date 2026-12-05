import { config as loadDotenv } from 'dotenv'
import { randomBytes } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { createApp } from '../apps/api/src/app.js'
import type { Db, DbResult } from '../apps/api/src/db.js'

// Runs only when DATABASE_URL is present. Every table it creates lives in a
// temporary schema that is dropped at the end. The URL and row contents are
// never printed.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
loadDotenv({ path: path.join(root, '.env'), quiet: true })

const databaseUrl = process.env.DATABASE_URL?.trim()
if (!databaseUrl) {
  console.log('DATABASE_URL is not set; remote check skipped.')
  process.exit(0)
}

const SIMULATED = '66666666-6666-4666-8666-666666666666'
const PIN = '482913'

function sslFor(url: string): pg.ClientConfig['ssl'] {
  try {
    const parsed = new URL(url)
    const mode = parsed.searchParams.get('sslmode')?.toLowerCase()
    const supabaseHost = /(^|\.)supabase\.(co|com)$/i.test(parsed.hostname)
    if (mode === 'verify-full' || mode === 'verify-ca') return { rejectUnauthorized: true }
    if (mode === 'require' || mode === 'prefer' || supabaseHost) return { rejectUnauthorized: false }
  } catch {
    // Fall through to the driver default.
  }
  return undefined
}

function clientDb(client: pg.Client): Db {
  const query = async <T>(sql: string, params: readonly unknown[] = []): Promise<DbResult<T>> => {
    const result = await client.query(sql, params as unknown[])
    return { rows: result.rows as T[], rowCount: result.rowCount ?? 0 }
  }
  const transaction = async <T>(fn: (tx: Db) => Promise<T>): Promise<T> => {
    await client.query('begin')
    try {
      const result = await fn({ query, transaction: async () => { throw new Error('nested') } })
      await client.query('commit')
      return result
    } catch (error) {
      await client.query('rollback').catch(() => {})
      throw error
    }
  }
  return { query, transaction }
}

const schema = `lesua_check_${randomBytes(6).toString('hex')}`
const client = new pg.Client({
  connectionString: databaseUrl,
  ssl: sslFor(databaseUrl),
  connectionTimeoutMillis: 5000,
})

let failures = 0
function report(step: string, ok: boolean): void {
  console.log(`${ok ? 'pass' : 'fail'}  ${step}`)
  if (!ok) failures += 1
}

async function main(): Promise<void> {
  await client.connect()
  await client.query(`create schema "${schema}"`)
  await client.query(`set search_path to "${schema}"`)

  const migrationsDir = path.join(root, 'db', 'migrations')
  const files = (await readdir(migrationsDir)).filter((file) => file.endsWith('.sql')).sort()
  for (const file of files) {
    await client.query(await readFile(path.join(migrationsDir, file), 'utf8'))
  }
  await client.query(await readFile(path.join(root, 'db', 'seed.sql'), 'utf8'))
  report('temporary schema migrated and seeded', true)

  const db = clientDb(client)
  const app = createApp({
    db,
    webDist: '/nonexistent',
    reportKey: Buffer.alloc(32, 29),
    adminSessionSecret: Buffer.alloc(32, 23),
    pinHashRounds: 4,
    rateLimit: false,
    allowDraftKnowledge: true,
    communityWriteEnabled: true,
  })

  const submit = await app.request('/reports/submit', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      pathway: 'support_request',
      age_group: '25-34',
      language: 'en',
      pin: PIN,
      destinations: [
        {
          destination_id: SIMULATED,
          need: 'legal',
          fields: { age_group: '25-34', district: 'Bole' },
          consent: {
            fields_consented: ['age_group', 'district'],
            consent_text_version: 'remote-check-v1',
          },
        },
        {
          destination_id: SIMULATED,
          need: 'psychosocial',
          fields: { age_group: '25-34' },
          consent: {
            fields_consented: ['age_group'],
            consent_text_version: 'remote-check-v1',
          },
        },
      ],
    }),
  })
  const submitBody = (await submit.json().catch(() => null)) as { case_code?: string } | null
  const caseCode = submitBody?.case_code ?? ''
  report('support request with two needs', submit.status === 201 && caseCode !== '')

  const status = await app.request('/reports/status', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ case_code: caseCode, pin: PIN }),
  })
  report('status lookup', status.status === 200)

  await client.query(
    `update referrals set status = 'received', acknowledged_on = current_date
      where report_id = (select id from reports where case_code = $1)`,
    [caseCode],
  )
  const withdraw = await app.request('/reports/withdraw', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ case_code: caseCode, pin: PIN }),
  })
  report('withdraw refused after receipt', withdraw.status === 409)

  const sessionId = `check-${randomBytes(8).toString('hex')}`
  const ussdSteps = ['', '2', '1', '3', '1', PIN, '1']
  let ussdOk = true
  for (const text of ussdSteps) {
    const response = await app.request('/ussd', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId, text }),
    })
    if (response.status !== 200) ussdOk = false
  }
  report('USSD submit', ussdOk)

  const token = 'remote-check-token-0001'
  const post = await app.request('/posts', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-leswa-community': token,
    },
    body: JSON.stringify({
      type: 'question',
      body: 'A synthetic remote-check question.',
      language: 'en',
    }),
  })
  const postBody = (await post.json().catch(() => null)) as { id?: string } | null
  const flag =
    postBody?.id
      ? await app.request('/flags', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            target_type: 'post',
            target_id: postBody.id,
            reason: 'other',
          }),
        })
      : null
  report('community post and flag', post.status === 201 && flag?.status === 201)
}

try {
  await main()
} catch (error) {
  report(`remote check aborted (${error instanceof Error ? error.name : 'unknown error'})`, false)
} finally {
  try {
    await client.query(`drop schema if exists "${schema}" cascade`)
  } catch {
    console.log('fail  temporary schema cleanup')
    failures += 1
  }
  await client.end().catch(() => {})
}

console.log(failures === 0 ? 'remote check passed' : `remote check failed (${failures})`)
process.exit(failures === 0 ? 0 : 1)
