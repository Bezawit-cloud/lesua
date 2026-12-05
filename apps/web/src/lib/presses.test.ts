import { describe, expect, it, vi } from 'vitest'
import { createMultiPress } from './presses'

describe('multi press', () => {
  it('triggers on the third press inside the window', () => {
    let now = 0
    const onTrigger = vi.fn()
    const press = createMultiPress({
      required: 3,
      windowMs: 800,
      onTrigger,
      now: () => now,
    })

    press()
    now = 100
    press()
    now = 200
    press()

    expect(onTrigger).toHaveBeenCalledTimes(1)
  })

  it('does not trigger when the presses are too far apart', () => {
    let now = 0
    const onTrigger = vi.fn()
    const press = createMultiPress({
      required: 3,
      windowMs: 800,
      onTrigger,
      now: () => now,
    })

    press()
    now = 1000
    press()
    now = 2000
    press()

    expect(onTrigger).not.toHaveBeenCalled()
  })
})
