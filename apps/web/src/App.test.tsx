import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { KEYS } from './lib/storage'

describe('safety shell app', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('writes nothing to localStorage on first load before she chooses', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')

    render(<App />)

    expect(setItem).not.toHaveBeenCalled()
    expect(screen.getByTestId('onboarding-language')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('እንኳን')
  })

  it('runs language, promises, private-entry choice and the one-time Telegram note', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByTestId('language-en'))
    await user.click(screen.getByTestId('onboarding-language-continue'))
    expect(screen.getByTestId('onboarding-promises')).toBeInTheDocument()

    await user.click(screen.getByTestId('onboarding-promises-continue'))
    expect(screen.getByTestId('onboarding-private')).toBeInTheDocument()

    await user.click(screen.getByTestId('private-not-now'))
    expect(screen.getByTestId('onboarding-telegram')).toBeInTheDocument()

    await user.click(screen.getByTestId('telegram-later'))
    expect(screen.getByTestId('full-home')).toBeInTheDocument()
    expect(window.localStorage.getItem(KEYS.onboarded)).toBe('1')
  })

  it('clears the session after one confirmation and returns to onboarding', async () => {
    window.localStorage.setItem(KEYS.onboarded, '1')
    const user = userEvent.setup()
    render(<App />)

    expect(screen.getByTestId('full-home')).toBeInTheDocument()
    await user.click(screen.getByTestId('home-profile'))
    await user.click(screen.getByTestId('profile-clear-session'))

    expect(screen.getByTestId('clear-session-dialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'አጽዳ' }))

    expect(screen.getByTestId('onboarding-language')).toBeInTheDocument()
    expect(window.localStorage.length).toBe(0)
    expect(window.sessionStorage.length).toBe(0)
  })
})
