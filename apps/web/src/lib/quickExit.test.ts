import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearDraftAndSessionStorage, getSession, setCaseCode, setDraft } from './session'
import { readLanguage, writeLanguage } from './language'
import { setUpGestureOnly } from './privateEntry'
import { runQuickExit } from './quickExit'
import { KEYS } from './storage'
import { clearEverything } from './session'

describe('quick exit', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
  })

  it('clears the draft, case code and sessionStorage but keeps private entry and language', () => {
    setUpGestureOnly(window.localStorage)
    writeLanguage(window.localStorage, 'en')
    setDraft('a private draft', window.sessionStorage)
    setCaseCode('LESUA-TEST-1', window.sessionStorage)

    const replace = vi.fn()
    const closeTelegram = vi.fn(() => true)

    runQuickExit(
      {
        clearDraftAndSession: () => clearDraftAndSessionStorage(window.sessionStorage),
        closeTelegram,
        replace,
      },
      'https://example.invalid/',
    )

    expect(getSession()).toEqual({ draft: '', caseCode: '' })
    expect(window.sessionStorage.length).toBe(0)
    expect(closeTelegram).toHaveBeenCalledTimes(1)
    expect(replace).not.toHaveBeenCalled()

    // The strong local data survives a quick exit.
    expect(window.localStorage.getItem(KEYS.privateEntry)).not.toBeNull()
    expect(readLanguage(window.localStorage)).toBe('en')
  })

  it('uses the neutral replacement URL when Telegram is not available', () => {
    const replace = vi.fn()
    runQuickExit(
      {
        clearDraftAndSession: () => clearDraftAndSessionStorage(window.sessionStorage),
        closeTelegram: () => false,
        replace,
      },
      'https://neutral.example/',
    )

    expect(replace).toHaveBeenCalledWith('https://neutral.example/')
  })
})

describe('clear my session', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
  })

  it('wipes localStorage, sessionStorage and the in-memory session', () => {
    setUpGestureOnly(window.localStorage)
    writeLanguage(window.localStorage, 'en')
    setDraft('draft', window.sessionStorage)
    setCaseCode('CASE-1', window.sessionStorage)

    clearEverything(window.localStorage, window.sessionStorage)

    expect(window.localStorage.length).toBe(0)
    expect(window.sessionStorage.length).toBe(0)
    expect(getSession()).toEqual({ draft: '', caseCode: '' })
  })
})
