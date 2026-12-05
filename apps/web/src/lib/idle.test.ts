import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createIdleWatcher } from './idle'

describe('idle watcher', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('calls onIdle after 60 seconds without a reset', () => {
    const onIdle = vi.fn()
    createIdleWatcher(onIdle, 60_000)

    vi.advanceTimersByTime(59_999)
    expect(onIdle).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(onIdle).toHaveBeenCalledTimes(1)
  })

  it('resets the timer and stops cleanly', () => {
    const onIdle = vi.fn()
    const watcher = createIdleWatcher(onIdle, 60_000)

    vi.advanceTimersByTime(30_000)
    watcher.reset()
    vi.advanceTimersByTime(30_000)
    expect(onIdle).not.toHaveBeenCalled()

    vi.advanceTimersByTime(30_000)
    expect(onIdle).toHaveBeenCalledTimes(1)

    watcher.stop()
    vi.advanceTimersByTime(120_000)
    expect(onIdle).toHaveBeenCalledTimes(1)
  })
})
