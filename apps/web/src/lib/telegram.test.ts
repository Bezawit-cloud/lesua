import { afterEach, describe, expect, it, vi } from 'vitest'
import { closeTelegram, initTelegram } from './telegram'

type FakeWebApp = {
  close: ReturnType<typeof vi.fn>
  ready: ReturnType<typeof vi.fn>
  expand: ReturnType<typeof vi.fn>
  setHeaderColor: ReturnType<typeof vi.fn>
  setBackgroundColor: ReturnType<typeof vi.fn>
  setBottomBarColor: ReturnType<typeof vi.fn>
}

function setWebApp(app: FakeWebApp | null) {
  ;(window as unknown as { Telegram?: { WebApp: FakeWebApp } }).Telegram = app
    ? { WebApp: app }
    : undefined
}

function fakeApp(): FakeWebApp {
  return {
    close: vi.fn(),
    ready: vi.fn(),
    expand: vi.fn(),
    setHeaderColor: vi.fn(),
    setBackgroundColor: vi.fn(),
    setBottomBarColor: vi.fn(),
  }
}

afterEach(() => {
  setWebApp(null)
  vi.restoreAllMocks()
})

describe('Telegram bridge', () => {
  it('is a no-op in a normal browser', () => {
    expect(() => initTelegram()).not.toThrow()
    expect(closeTelegram()).toBe(false)
  })

  it('readies, expands, follows the palette and closes', () => {
    const app = fakeApp()
    setWebApp(app)
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      getPropertyValue: (name: string) =>
        name === '--color-surface' ? '#fff5e9' : name === '--color-surface-card' ? '#ffffff' : '',
    } as CSSStyleDeclaration)

    initTelegram()

    expect(app.ready).toHaveBeenCalledTimes(1)
    expect(app.expand).toHaveBeenCalledTimes(1)
    expect(app.setHeaderColor).toHaveBeenCalledWith('#fff5e9')
    expect(app.setBackgroundColor).toHaveBeenCalledWith('#fff5e9')
    expect(app.setBottomBarColor).toHaveBeenCalledWith('#ffffff')

    expect(closeTelegram()).toBe(true)
    expect(app.close).toHaveBeenCalledTimes(1)
  })
})
