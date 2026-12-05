import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { CrisisCard } from './CrisisCard'
import { translate } from '../i18n'
import type { Provider } from '../lib/reportApi'
import { KEYS, writeJson } from '../lib/storage'

const t = (key: string) => translate('en', key).text

function provider(overrides: Partial<Provider>): Provider {
  return {
    id: 'crisis-1',
    name: 'Crisis Line',
    category: ['medical'],
    services: [],
    languages: ['am'],
    accepts_referrals: false,
    phone: '991',
    website: null,
    hours: null,
    public_location: null,
    city: null,
    crisis_card: true,
    verified_on: null,
    verified_how: 'phone call',
    ...overrides,
  }
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('CrisisCard', () => {
  it('shows exactly the confirmed crisis numbers with tel: links', async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        providers: [
          provider({ id: 'police', name: 'Police emergency', phone: '991' }),
          provider({ id: 'ambulance', name: 'Ambulance', phone: '907' }),
          provider({ id: 'helpline', name: 'National GBV helpline, run by EWLA with Ethio Telecom', phone: '7711' }),
          provider({
            id: 'trafficking',
            name: 'Anti-trafficking hotline (trafficking and unsafe migration only)',
            phone: '8797',
            crisis_card: false,
          }),
        ],
      }),
    })) as unknown as typeof fetch

    render(<CrisisCard language="en" onBack={() => {}} t={t} />)

    await waitFor(() => expect(screen.getAllByTestId('crisis-number')).toHaveLength(3))
    const hrefs = screen
      .getAllByTestId('crisis-number')
      .map((item) => item.querySelector('a')?.getAttribute('href'))
    expect(hrefs).toEqual(['tel:991', 'tel:907', 'tel:7711'])
    // 8797 is never on the crisis card.
    expect(document.body.textContent).not.toContain('8797')
    // No verification label remains.
    expect(document.body.textContent?.toLowerCase()).not.toContain('verified')
  })

  it('keeps the honest unverified text when there are no crisis providers', async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ providers: [] }),
    })) as unknown as typeof fetch

    render(<CrisisCard language="am" onBack={() => {}} t={t} />)
    await waitFor(() => expect(screen.getByTestId('crisis-empty')).toBeInTheDocument())
  })

  it('falls back to the cached numbers when the API is offline', async () => {
    writeJson(window.localStorage, KEYS.crisisProviders, [provider({ id: 'cached', name: 'Police emergency', phone: '991' })])
    globalThis.fetch = vi.fn(async () => {
      throw new Error('offline')
    }) as unknown as typeof fetch

    render(<CrisisCard language="en" onBack={() => {}} t={t} />)

    await waitFor(() => expect(screen.getByTestId('crisis-number')).toHaveTextContent('991'))
  })
})
