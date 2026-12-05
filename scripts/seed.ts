import { config as loadDotenv } from 'dotenv'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
loadDotenv({ path: path.join(root, '.env'), quiet: true })

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  console.error('DATABASE_URL is not set. Copy .env.example to .env first.')
  process.exit(1)
}

const seedSql = await readFile(path.join(root, 'db', 'seed.sql'), 'utf8')
const client = new pg.Client({ connectionString: databaseUrl, connectionTimeoutMillis: 3000 })

try {
  await client.connect()
} catch {
  console.error('Could not reach the database. Is Postgres running? Try: npm run db:up')
  process.exit(1)
}

try {
  await client.query('begin')
  await client.query(seedSql)
  await client.query('commit')
  console.log('seed applied (synthetic data only)')

  const counts = await client.query<{
    providers: string
    reports: string
    referrals: string
    unverified: string
    with_phone: string
  }>(`
    select
      (select count(*) from providers)::text as providers,
      (select count(*) from reports where is_simulated)::text as reports,
      (select count(*) from referrals)::text as referrals,
      (select count(*) from providers where verified_on is null)::text as unverified,
      (select count(*) from providers where phone is not null)::text as with_phone
  `)

  const row = counts.rows[0]
  console.log(
    `providers=${row.providers} (unverified=${row.unverified}, with phone=${row.with_phone}) ` +
      `reports=${row.reports} referrals=${row.referrals}`,
  )
} catch (error) {
  await client.query('rollback').catch(() => {})
  console.error(`seed failed: ${error instanceof Error ? error.name : 'unknown error'}`)
  process.exitCode = 1
} finally {
  await client.end()
}
