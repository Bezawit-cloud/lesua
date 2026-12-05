import { useEffect, useRef } from 'react'
import { createMultiPress } from '../lib/presses'
import { quickExit } from '../lib/quickExit'

const TAP_WINDOW_MS = 800
const ESCAPE_WINDOW_MS = 1500

function isInteractive(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  return Boolean(
    target.closest(
      'input, textarea, select, a, button, [role="button"], [role="textbox"], [contenteditable="true"], [contenteditable=""]',
    ),
  )
}

/**
 * Triple-tap on a non-text area and three Escape presses. Disabled on the
 * cover screen, where there is no safety control at all.
 */
export function useQuickExit(enabled: boolean, onExit: () => void = quickExit): void {
  const exitRef = useRef(onExit)

  useEffect(() => {
    exitRef.current = onExit
  }, [onExit])

  useEffect(() => {
    if (!enabled) return

    const taps = createMultiPress({
      required: 3,
      windowMs: TAP_WINDOW_MS,
      onTrigger: () => exitRef.current(),
    })
    const escapes = createMultiPress({
      required: 3,
      windowMs: ESCAPE_WINDOW_MS,
      onTrigger: () => exitRef.current(),
    })

    const handlePointer = (event: PointerEvent) => {
      if (isInteractive(event.target)) return
      taps()
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') escapes()
    }

    document.addEventListener('pointerup', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('pointerup', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [enabled])
}
