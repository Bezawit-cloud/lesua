import { describe, expect, it } from 'vitest'
import { addisSlot, currentCardId, pickBySlot } from './binawkewRotation'

const pool = [
  { id: 'card-1' },
  { id: 'card-2' },
  { id: 'card-3' },
  { id: 'card-4' },
  { id: 'card-5' },
  { id: 'card-6' },
  { id: 'card-7' },
  { id: 'card-8' },
]

describe('the Binawkew 3-hour Addis rotation', () => {
  it('keeps the same card within one 3-hour slot', () => {
    const slotStart = new Date('2026-03-01T03:00:00Z') // 06:00 Addis
    const tenMinutesLater = new Date(slotStart.getTime() + 10 * 60 * 1000)
    const a = currentCardId(pool, { now: slotStart })
    const b = currentCardId(pool, { now: tenMinutesLater })
    expect(a).toBe(b)
  })

  it('moves to a different card in the next slot', () => {
    const slotOne = new Date('2026-03-01T03:00:00Z')
    const slotTwo = new Date('2026-03-01T06:00:00Z')
    const a = currentCardId(pool, { now: slotOne })
    const b = currentCardId(pool, { now: slotTwo })
    expect(a).not.toBe(b)
  })

  it('wraps around after the last card', () => {
    // Addis day runs 8 slots; 20:59:59Z is still slot 7, 21:00:00Z wraps to slot 0.
    expect(addisSlot(new Date('2026-03-01T20:59:59Z'))).toBe(7)
    expect(addisSlot(new Date('2026-03-01T21:00:00Z'))).toBe(0)
    expect(currentCardId(pool, { now: new Date('2026-03-01T20:59:59Z') })).toBe(pickBySlot(pool, 7).id)
    expect(currentCardId(pool, { now: new Date('2026-03-01T21:00:00Z') })).toBe(pickBySlot(pool, 0).id)
    // Wrap-around: slot 7 and slot 0 show different cards.
    expect(currentCardId(pool, { now: new Date('2026-03-01T20:59:59Z') })).not.toBe(
      currentCardId(pool, { now: new Date('2026-03-01T21:00:00Z') }),
    )
  })

  it('pins the first card when rotation is off', () => {
    expect(currentCardId(pool, { now: new Date('2026-03-01T12:00:00Z'), rotationOff: true })).toBe('card-1')
  })

  it('honours the demo ?card override', () => {
    expect(currentCardId(pool, { now: new Date('2026-03-01T12:00:00Z'), overrideId: 'card-5' })).toBe('card-5')
  })

  it('ignores an override id that is not in the pool', () => {
    expect(currentCardId(pool, { now: new Date('2026-03-01T12:00:00Z'), overrideId: 'nope' })).not.toBe('nope')
  })
})
