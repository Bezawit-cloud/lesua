import pg from 'pg'
import { config } from './config.js'

/**
 * The small database surface used by the report routes.
 *
 * Production uses node-postgres. Tests inject a PGlite adapter that implements
 * the same interface, so report behaviour is exercised against real Postgres
 * SQL without Docker.
 */
export interface DbResult<T> {
  rows: T[]
  rowCount?: number
}

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: readonly unknown[]): Promise<DbResult<T>>
  transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>
}

interface ClientLike {
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[]; rowCount?: number | null }>
  release(): void
}

export interface PoolLike {
  connect(): Promise<ClientLike>
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[]; rowCount?: number | null }>
}

// A tiny pool, created on first use. Nothing here logs a connection string.
let pool: pg.Pool | null = null

function poolConfig(): pg.PoolConfig {
  const options: pg.PoolConfig = {
    connectionString: config.databaseUrl,
    // Supabase's free tier is small; keep five pooled clients at most.
    max: 5,
    connectionTimeoutMillis: 1500,
    idleTimeoutMillis: 10_000,
  }

  // Supabase requires TLS. The session pooler string usually carries
  // sslmode=require; accept it when present, and default to TLS for Supabase
  // hosts. No URL or credential is ever logged.
  try {
    const url = new URL(config.databaseUrl)
    const sslMode = url.searchParams.get('sslmode')?.toLowerCase()
    const supabaseHost = /(^|\.)supabase\.(co|com)$/i.test(url.hostname)
    if (sslMode === 'verify-full' || sslMode === 'verify-ca') {
      options.ssl = { rejectUnauthorized: true }
    } else if (sslMode === 'require' || sslMode === 'prefer' || supabaseHost) {
      options.ssl = { rejectUnauthorized: false }
    }
  } catch {
    // Leave TLS to the driver when the URL cannot be parsed.
  }

  return options
}

export function getPool(): pg.Pool {
  if (!pool) {
    pool = new pg.Pool(poolConfig())
    pool.on('error', () => {
      // Intentionally quiet: connection errors can carry the connection string.
    })
  }
  return pool
}

function pgQuery(client: Pick<ClientLike, 'query'> & Partial<ClientLike>): Db['query'] {
  return async <T>(sql: string, params: readonly unknown[] = []): Promise<DbResult<T>> => {
    const result = await client.query(sql, params as unknown[])
    return { rows: result.rows as T[], rowCount: result.rowCount ?? 0 }
  }
}

/**
 * Build the query surface from any pool-shaped object. Exported so the
 * transaction guarantees can be tested with a fake pool.
 */
export function createPgDb(poolLike: PoolLike = getPool() as unknown as PoolLike): Db {
  return {
    query: pgQuery(poolLike),
    async transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
      // Exactly one checked-out client owns BEGIN, the work, COMMIT/ROLLBACK,
      // and release. A nested transaction is rejected rather than silently
      // joining the outer one.
      const client = await poolLike.connect()
      const tx: Db = {
        query: pgQuery(client),
        transaction: async () => {
          throw new Error('nested transactions are not supported')
        },
      }
      try {
        await client.query('begin')
        const result = await fn(tx)
        await client.query('commit')
        return result
      } catch (error) {
        await client.query('rollback').catch(() => {})
        throw error
      } finally {
        client.release()
      }
    },
  }
}

let db: Db | null = null

export function getDb(): Db {
  if (!db) db = createPgDb()
  return db
}

export type DbState = 'up' | 'down'

export async function checkDb(): Promise<DbState> {
  try {
    await getPool().query('select 1')
    return 'up'
  } catch {
    return 'down'
  }
}

export async function closeDb(): Promise<void> {
  if (pool) {
    await pool.end()
    pool = null
  }
  db = null
}
