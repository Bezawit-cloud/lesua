import { PGlite } from '@electric-sql/pglite'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Db, DbResult } from '../../src/db.js'

const repoRoot = fileURLToPath(new URL('../../../../', import.meta.url))

async function applyMigrations(raw: PGlite): Promise<void> {
  const dir = path.join(repoRoot, 'db', 'migrations')
  const files = (await readdir(dir)).filter((file) => file.endsWith('.sql')).sort()
  for (const file of files) {
    const sql = await readFile(path.join(dir, file), 'utf8')
    await raw.exec(sql)
  }
}

class PgliteAdapter implements Db {
  constructor(readonly raw: PGlite) {}

  async query<T = Record<string, unknown>>(
    sql: string,
    params: readonly unknown[] = [],
  ): Promise<DbResult<T>> {
    const result = await this.raw.query<T>(sql, params as unknown[])
    return { rows: result.rows, rowCount: result.rows.length }
  }

  async transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
    return this.raw.transaction(async (tx) => {
      const wrapped: Db = {
        query: async <R = Record<string, unknown>>(
          sql: string,
          params: readonly unknown[] = [],
        ): Promise<DbResult<R>> => {
          const result = await tx.query<R>(sql, params as unknown[])
          return { rows: result.rows, rowCount: result.rows.length }
        },
        transaction: async () => {
          throw new Error('nested transactions are not supported')
        },
      }
      return fn(wrapped)
    })
  }
}

export interface TestDb extends Db {
  raw: PGlite
  close(): Promise<void>
  count(sql: string, params?: readonly unknown[]): Promise<number>
}

export async function createTestDb(options: { seed?: boolean } = {}): Promise<TestDb> {
  const raw = new PGlite()
  await applyMigrations(raw)
  if (options.seed !== false) {
    const seed = await readFile(path.join(repoRoot, 'db', 'seed.sql'), 'utf8')
    await raw.exec(seed)
  }

  const adapter = new PgliteAdapter(raw)
  return Object.assign(adapter, {
    raw,
    async close() {
      await raw.close()
    },
    async count(sql: string, params: readonly unknown[] = []) {
      const result = await adapter.query<{ count: number | string }>(sql, params)
      return Number(result.rows[0]?.count ?? 0)
    },
  })
}
