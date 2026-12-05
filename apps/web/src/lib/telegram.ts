interface TelegramWebApp {
  close?: () => void
  ready?: () => void
  expand?: () => void
  setHeaderColor?: (color: string) => void
  setBackgroundColor?: (color: string) => void
  setBottomBarColor?: (color: string) => void
}

function getWebApp(): TelegramWebApp | null {
  const telegram = (window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram
  return telegram?.WebApp ?? null
}

/**
 * Read a palette value from CSS instead of repeating a hex code in TypeScript.
 * The single palette lives in index.css, so Telegram's chrome follows it too.
 */
function palette(name: string): string | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null
  const value = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim()
  return value === '' ? null : value
}

/** Match Telegram's header, background and bottom bar to the Lesua surface. */
function applyChromeColors(app: TelegramWebApp): void {
  const surface = palette('--color-surface')
  const card = palette('--color-surface-card') ?? surface
  if (surface) {
    app.setHeaderColor?.(surface)
    app.setBackgroundColor?.(surface)
  }
  if (card) app.setBottomBarColor?.(card)
}

/** Called once at startup. It asks for no permissions and shows no prompt. */
export function initTelegram(): void {
  try {
    const app = getWebApp()
    if (!app) return
    app.ready?.()
    app.expand?.()
    applyChromeColors(app)
  } catch {
    // A browser without Telegram, or an older client, simply continues.
  }
}

export function closeTelegram(): boolean {
  const app = getWebApp()
  if (!app?.close) return false
  try {
    app.close()
    return true
  } catch {
    return false
  }
}
