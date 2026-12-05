import { QUICK_EXIT_URL } from '../config'
import { clearDraftAndSessionStorage } from './session'
import { closeTelegram } from './telegram'

export interface QuickExitDeps {
  /** Clears the draft, the case code and sessionStorage. Never localStorage. */
  clearDraftAndSession: () => void
  /** Returns true when Telegram accepted close(). */
  closeTelegram: () => boolean
  replace: (url: string) => void
}

export const quickExitDeps: QuickExitDeps = {
  clearDraftAndSession: () => clearDraftAndSessionStorage(),
  closeTelegram,
  replace: (url) => window.location.replace(url),
}

/**
 * The quick exit itself. It is deliberately synchronous and small so it can
 * run on the third tap or the third Escape without waiting for a render.
 */
export function runQuickExit(
  deps: QuickExitDeps = quickExitDeps,
  url: string = QUICK_EXIT_URL,
): void {
  deps.clearDraftAndSession()
  if (!deps.closeTelegram()) deps.replace(url)
}

export const quickExit = (): void => runQuickExit()
