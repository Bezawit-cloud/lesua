import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { FindSupport } from './FindSupport'
import { translate, type Language } from '../i18n'
import type { Provider } from '../lib/reportApi'

const t = (key: string) => translate('en', key).text

function provider(overrides: Partial<Provider>): Provider {
  return {
    id: 'p1',
    name: 'Test Provider',
    category: ['medical'],
    services: ['medical_care'],
    languages: ['am', 'en'],
    accepts_referrals: false,
    phone: null,
    website: null,
    hours: null,
    public_location: null,
    city: 'Addis Ababa',
    crisis_card: false,
    verified_on: null,
    verified_how: null,
    ...overrides,
  }
}

function mockProviders(providers: Provider[]) {
  globalThis.fetch = vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ providers }),
  })) as unknown as typeof fetch
}

function renderDirectory(language: Language = 'en') {
  return render(
    <FindSupport t={t} language={language} onBack={() => {}} onImmediateHelp={() => {}} />,
  )
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('Find Support directory', () => {
  it('shows only the confirmed numbers as tappable tel: links', async () => {
    mockProviders([
      provider({ id: 'police', name: 'Police emergency', category: ['emergency'], phone: '991' }),
      provider({ id: 'ambulance', name: 'Ambulance', category: ['emergency'], phone: '907' }),
      provider({ id: 'helpline', name: 'National GBV helpline, run by EWLA with Ethio Telecom', category: ['legal'], phone: '7711' }),
      provider({ id: 'trafficking', name: 'Anti-trafficking hotline (trafficking and unsafe migration only)', category: ['social_support'], phone: '8797' }),
      provider({ id: 'office', name: 'EWLA office', category: ['legal'] }),
    ])
    renderDirectory()

    const links = await waitFor(() => screen.getAllByTestId('provider-call'))
    expect(links).toHaveLength(4)
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      'tel:991',
      'tel:907',
      'tel:7711',
      'tel:8797',
    ])

    // The record without a number shows the quiet line and no Call button.
    expect(screen.getAllByTestId('provider-no-phone')).toHaveLength(1)
    expect(screen.getByText('No phone number listed yet.')).toBeInTheDocument()

    // The number is displayed beside the button.
    expect(links.map((link) => link.textContent)).toEqual([
      'Call 991',
      'Call 907',
      'Call 7711',
      'Call 8797',
    ])

    // Nothing says verified anymore.
    expect(document.body.textContent?.toLowerCase()).not.toContain('verified')
  })

  it('never shows the simulated recipient', async () => {
    mockProviders([
      provider({
        id: 'sim',
        name: 'Simulated Recipient (demo)',
        category: ['medical'],
      }),
      provider({ id: 'real', name: 'Visible Clinic' }),
    ])
    renderDirectory()

    await waitFor(() => expect(screen.getByText('Visible Clinic')).toBeInTheDocument())
    expect(screen.queryByText('Simulated Recipient (demo)')).toBeNull()
  })

  it('never shows an address for a shelter and explains the referral', async () => {
    mockProviders([
      provider({
        id: 'shelter',
        name: 'Shelter Referral',
        category: ['protection'],
        city: 'Addis Ababa',
        public_location: 'Never show this address',
        languages: [],
      }),
    ])
    renderDirectory()

    await waitFor(() => expect(screen.getByTestId('provider-card')).toBeInTheDocument())
    expect(document.body.textContent).not.toContain('Never show this address')
    expect(screen.queryByTestId('provider-directions')).toBeNull()
    expect(screen.getByText(/ask about referral/i)).toBeInTheDocument()
  })

  it('filters by type, language and city chips', async () => {
    mockProviders([
      provider({ id: 'a', name: 'Medical Amharic', category: ['medical'], languages: ['am'] }),
      provider({ id: 'b', name: 'Legal Oromo', category: ['legal'], languages: ['om'] }),
      provider({ id: 'c', name: 'Adis Emergency', category: ['emergency'], languages: [], city: 'Addis Ababa' }),
      provider({ id: 'd', name: 'Hawassa Legal', category: ['legal'], languages: [], city: 'Hawassa' }),
    ])
    renderDirectory('am')

    await waitFor(() => expect(screen.getByText('Medical Amharic')).toBeInTheDocument())

    // City chips appear from the data and filter the list.
    expect(screen.getByTestId('find-support-city-Addis-Ababa')).toBeInTheDocument()
    expect(screen.getByTestId('find-support-city-Hawassa')).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('find-support-city-Hawassa'))
    await waitFor(() => expect(screen.queryByText('Adis Emergency')).toBeNull())
    expect(screen.getByText('Hawassa Legal')).toBeInTheDocument()

    fireEvent.click(screen.getByTestId('find-support-city-all'))
    fireEvent.change(screen.getByTestId('find-support-language'), {
      target: { value: 'all' },
    })
    await waitFor(() => expect(screen.getByText('Legal Oromo')).toBeInTheDocument())

    fireEvent.change(screen.getByTestId('find-support-category'), {
      target: { value: 'legal' },
    })
    await waitFor(() => expect(screen.queryByText('Medical Amharic')).toBeNull())
    expect(screen.getByText('Legal Oromo')).toBeInTheDocument()
  })
})
