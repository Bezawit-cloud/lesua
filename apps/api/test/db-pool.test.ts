import { describe, expect, it } from 'vitest'
import { createPgDb, type PoolLike } from '../src/db.js'

function fakePool() {
  const events: string[] = []
  const client = {
    async query(sql: string) {
      events.push(`client:${sql}`)
      return { rows: [], rowCount: 0 }
    },
    release() {
      events.push('release')
    },
  }
  const pool: PoolLike = {
    async connect() {
      return client
    },
    async query(sql: string) {
      events.push(`pool:${sql}`)
      return { rows: [], rowCount: 0 }
    },
  }
  return { pool, events }
}

describe('pool transaction guarantees', () => {
  it('runs BEGIN, the work and COMMIT on one client, then releases it', async () => {
    const { pool, events } = fakePool()
    const db = createPgDb(pool)

    const result = await db.transaction(async (tx) => {
      await tx.query('insert one')
      await tx.query('insert two')
      return 'done'
    })

    expect(result).toBe('done')
    expect(events).toEqual([
      'client:begin',
      'client:insert one',
      'client:insert two',
      'client:commit',
      'release',
    ])
  })

  it('rolls back and still releases the same client on failure', async () => {
    const { pool, events } = fakePool()
    const db = createPgDb(pool)

    await expect(
      db.transaction(async (tx) => {
        await tx.query('insert one')
        throw new Error('boom')
      }),
    ).rejects.toThrow('boom')

    expect(events).toEqual(['client:begin', 'client:insert one', 'client:rollback', 'release'])
  })

  it('rejects nested transactions instead of silently joining one client', async () => {
    const { pool } = fakePool()
    const db = createPgDb(pool)
    await expect(
      db.transaction(async (tx) => {
        await tx.transaction(async () => 'nested')
      }),
    ).rejects.toThrow('nested transactions are not supported')
  })
})
