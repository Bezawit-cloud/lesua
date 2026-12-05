import { config as loadDotenv } from 'dotenv'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
loadDotenv({ path: path.join(root, '.env'), quiet: true })

const migrationsDir = path.join(root, 'db', 'migrations')
const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  console.error('DATABASE_URL is not set. Copy .env.example to .env first.')
  process.exit(1)
}

const client = new pg.Client({ connectionString: databaseUrl, connectionTimeoutMillis: 3000 })

try {
  await client.connect()
} catch {
  console.error('Could not reach the database. Is Postgres running? Try: npm run db:up')
  process.exit(1)
}

try {
  await client.query(`
    create table if not exists schema_migrations (
      filename text primary key,
      applied_at timestamptz not null default now()
    )
  `)

  const applied = new Set(
    (await client.query<{ filename: string }>('select filename from schema_migrations')).rows.map(
      (row) => row.filename,
    ),
  )

  const files = (await readdir(migrationsDir)).filter((file) => file.endsWith('.sql')).sort()

  let count = 0
  for (const file of files) {
    if (applied.has(file)) {
      console.log(`skip   ${file}`)
      continue
    }

    const sql = await readFile(path.join(migrationsDir, file), 'utf8')
    await client.query('begin')
    try {
      await client.query(sql)
      await client.query('insert into schema_migrations (filename) values ($1)', [file])
      await client.query('commit')
      console.log(`apply  ${file}`)
      count += 1
    } catch (error) {
      await client.query('rollback')
      // Print the file name, never the SQL or the connection string.
      console.error(`failed ${file}: ${error instanceof Error ? error.name : 'unknown error'}`)
      process.exitCode = 1
      break
    }
  }

  console.log(count === 0 ? 'database is up to date' : `applied ${count} migration(s)`)
} finally {
  await client.end()
}
