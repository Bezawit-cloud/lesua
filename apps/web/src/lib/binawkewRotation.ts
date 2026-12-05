/**
 * The Binawkew home card rotates every 3 hours on Africa/Addis_Ababa time.
 * Pure functions so tests can fake the clock. No timers, no polling.
 */
export const SLOT_MS = 3 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000
const ADDIS_OFFSET_MS = 3 * 60 * 60 * 1000

export function addisSlot(now: Date = new Date()): number {
  const addisMs = (now.getTime() + ADDIS_OFFSET_MS) % DAY_MS
  return Math.floor(addisMs / SLOT_MS)
}

export function pickBySlot<T>(pool: readonly T[], slot: number): T {
  const index = ((slot % pool.length) + pool.length) % pool.length
  return pool[index] as T
}

export interface CurrentCardOptions {
  now?: Date
  rotationOff?: boolean
  overrideId?: string | null
}

export function currentCardId<T extends { id: string }>(
  pool: readonly T[],
  options: CurrentCardOptions = {},
): string | null {
  if (pool.length === 0) return null
  const { now, rotationOff, overrideId } = options
  if (overrideId) {
    const pinned = pool.find((card) => card.id === overrideId)
    if (pinned) return pinned.id
  }
  if (rotationOff) return pool[0]?.id ?? null
  return pickBySlot(pool, addisSlot(now)).id
}
