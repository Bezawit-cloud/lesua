import { useEffect, useRef } from 'react'
import { createIdleWatcher } from '../lib/idle'

/**
 * Returns to cover after 60 seconds without input and as soon as the app goes
 * to the background. Only active on full screens when cover is set up.
 */
export function useReturnToCover(enabled: boolean, onReturn: () => void): void {
  const returnRef = useRef(onReturn)

  useEffect(() => {
    returnRef.current = onReturn
  }, [onReturn])

  useEffect(() => {
    if (!enabled) return

    const watcher = createIdleWatcher(() => returnRef.current())
    const reset = () => watcher.reset()
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') returnRef.current()
    }

    document.addEventListener('pointerdown', reset, true)
    document.addEventListener('keydown', reset, true)
    document.addEventListener('touchstart', reset, { passive: true })
    window.addEventListener('wheel', reset, { passive: true })
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      watcher.stop()
      document.removeEventListener('pointerdown', reset, true)
      document.removeEventListener('keydown', reset, true)
      document.removeEventListener('touchstart', reset)
      window.removeEventListener('wheel', reset)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [enabled])
}
