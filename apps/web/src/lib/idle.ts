export const IDLE_TIMEOUT_MS = 60_000

export interface IdleWatcher {
  reset: () => void
  stop: () => void
}

/**
 * Calls onIdle after `timeoutMs` without a reset. The hook feeds it pointer
 * and key events; tests drive it with fake timers.
 */
export function createIdleWatcher(
  onIdle: () => void,
  timeoutMs: number = IDLE_TIMEOUT_MS,
  setTimer: typeof setTimeout = setTimeout,
  clearTimer: typeof clearTimeout = clearTimeout,
): IdleWatcher {
  let handle: ReturnType<typeof setTimeout> | null = null

  const stop = () => {
    if (handle !== null) {
      clearTimer(handle)
      handle = null
    }
  }

  const reset = () => {
    stop()
    handle = setTimer(() => {
      handle = null
      onIdle()
    }, timeoutMs)
  }

  reset()
  return { reset, stop }
}
