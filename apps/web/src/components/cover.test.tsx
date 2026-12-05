import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { writeLanguage } from '../lib/language'
import { setUpGestureOnly, setUpWithPin } from '../lib/privateEntry'

const BLOCKED = /\b(violence|abuse|gbv|report|survivor|shelter|safe|support)\b/i

/** Real 2-second long press. The timer is part of the behaviour under test. */
async function longPressLogo() {
  const logo = screen.getByTestId('cover-logo')
  fireEvent.pointerDown(logo)
  await new Promise((resolve) => setTimeout(resolve, 2100))
  // The element may already be gone when gesture-only unlocks the screen.
  fireEvent.pointerUp(logo)
}

describe('cover screen', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
  })

  afterEach(() => {
    cleanup()
  })

  it.each(['am', 'en'] as const)(
    'shows no blocked word and no safety control in %s',
    (language) => {
      setUpGestureOnly(window.localStorage)
      writeLanguage(window.localStorage, language)
      render(<App />)

      expect(screen.getByTestId('cover-screen')).toBeInTheDocument()

      const scan = () => {
        expect(document.body.textContent ?? '').not.toMatch(BLOCKED)
      }

      scan()
      fireEvent.click(screen.getByTestId('cover-nav-opportunities'))
      scan()
      fireEvent.click(screen.getByTestId('cover-nav-learn'))
      scan()
      fireEvent.click(screen.getByTestId('cover-nav-profile'))
      scan()

      expect(screen.getByTestId('cover-reset')).toBeInTheDocument()
      expect(screen.queryByTestId('quick-exit')).toBeNull()
      expect(screen.queryByTestId('privacy-sheet')).toBeNull()
      expect(screen.queryByRole('button', { name: /switch to cover|ወደ መሸፈኛ/i })).toBeNull()
    },
  )

  it('treats a wrong PIN exactly like no PIN', async () => {
    await setUpWithPin('1234', window.localStorage)
    writeLanguage(window.localStorage, 'am')
    const user = userEvent.setup()
    render(<App />)

    const coverTextBefore = document.body.textContent

    // A short tap must not flash a PIN prompt.
    fireEvent.pointerDown(screen.getByTestId('cover-logo'))
    fireEvent.pointerUp(screen.getByTestId('cover-logo'))
    expect(screen.queryByTestId('cover-pin-sheet')).toBeNull()

    await longPressLogo()
    expect(screen.getByTestId('cover-pin-sheet')).toBeInTheDocument()

    await user.type(screen.getByTestId('cover-pin-input'), '9999')
    await user.click(screen.getByTestId('cover-pin-submit'))

    await waitFor(() => expect(screen.queryByTestId('cover-pin-sheet')).toBeNull())
    expect(screen.getByTestId('cover-screen')).toBeInTheDocument()
    expect(document.body.textContent).toBe(coverTextBefore)
    expect(document.body.textContent ?? '').not.toMatch(/wrong|incorrect|ስህተት/i)
  })

  it('unlocks with the correct PIN', async () => {
    await setUpWithPin('1234', window.localStorage)
    writeLanguage(window.localStorage, 'am')
    const user = userEvent.setup()
    render(<App />)

    await longPressLogo()
    await user.type(screen.getByTestId('cover-pin-input'), '1234')
    await user.click(screen.getByTestId('cover-pin-submit'))

    await waitFor(() => expect(screen.getByTestId('full-home')).toBeInTheDocument())
  })

  it('unlocks with a long press when gesture-only is set', async () => {
    setUpGestureOnly(window.localStorage)
    writeLanguage(window.localStorage, 'am')
    render(<App />)

    await longPressLogo()

    await waitFor(() => expect(screen.getByTestId('full-home')).toBeInTheDocument())
  })
})
