import { useEffect, useState } from 'react'
import { SimulatedBanner } from './SimulatedBanner'
import { Button, Card, EmptyState, ScreenHeader } from './ui'
import { LANGUAGES, type Language } from '../i18n'
import {
  fetchDirectoryProviders,
  SIMULATED_RECIPIENT_NAME,
  type Provider,
} from '../lib/reportApi'

interface FindSupportProps {
  t: (key: string) => string
  language: Language
  onBack: () => void
  onImmediateHelp: () => void
}

const CATEGORIES = [
  'emergency',
  'medical',
  'psychosocial',
  'legal',
  'protection',
  'women_organizations',
  'social_support',
] as const

type CategoryFilter = 'all' | (typeof CATEGORIES)[number]
type LanguageFilter = 'all' | Language
type CityFilter = 'all' | string

function isShelter(provider: Provider): boolean {
  return provider.category.includes('protection')
}

function mapsUrl(location: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`
}

/**
 * The real Find Support directory.
 *
 * Only the confirmed records carry a phone number and a Call button. Records
 * without a number show a quiet line instead. Shelters never show an address.
 */
export function FindSupport({ t, language, onBack, onImmediateHelp }: FindSupportProps) {
  const [providers, setProviders] = useState<Provider[]>([])
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [languageFilter, setLanguageFilter] = useState<LanguageFilter>(language)
  const [city, setCity] = useState<CityFilter>('all')
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    setState('loading')
    fetchDirectoryProviders(language)
      .then((rows) => {
        if (!active) return
        setProviders(rows)
        setState('ready')
      })
      .catch(() => {
        if (active) setState('error')
      })
    return () => {
      active = false
    }
  }, [language, reloadKey])

  const visible = providers
    .filter(
      (provider) =>
        provider.name.trim().toLowerCase() !== SIMULATED_RECIPIENT_NAME.toLowerCase(),
    )
    .filter((provider) => category === 'all' || provider.category.includes(category))
    .filter((provider) => city === 'all' || provider.city === city)
    .filter(
      (provider) =>
        languageFilter === 'all' ||
          provider.languages.length === 0 ||
          provider.languages.includes(languageFilter),
    )

  const cities = [...new Set(providers.map((provider) => provider.city).filter((c): c is string => Boolean(c)))]

  return (
    <section data-testid="find-support" className="space-y-4 pb-8">
      <SimulatedBanner text={t('home.demoBanner')} context="reporting" />

      <ScreenHeader
        onBack={onBack}
        backLabel={t('common.back')}
        title={t('findSupport.title')}
        body={t('findSupport.body')}
      />

      <Card tone="sage" className="space-y-2">
        <p className="text-body-md leading-relaxed text-on-surface">{t('findSupport.note')}</p>
        <Button
          variant="primary"
          onClick={onImmediateHelp}
          data-testid="find-support-crisis"
          className="px-4 py-2"
        >
          {t('helpReport.immediateTitle')}
        </Button>
      </Card>

      <Card tone="white" className="grid gap-3 sm:grid-cols-2">
        <label className="font-label text-label-md text-secondary-text">
          {t('findSupport.categoryLabel')}
          <select
            data-testid="find-support-category"
            value={category}
            onChange={(event) => setCategory(event.target.value as CategoryFilter)}
            className="mt-1 block min-h-[48px] w-full rounded-md border border-outline bg-surface px-3 py-2 text-body-md text-on-surface"
          >
            <option value="all">{t('findSupport.all')}</option>
            {CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {t(`findSupport.category.${value}`)}
              </option>
            ))}
          </select>
        </label>

        <label className="font-label text-label-md text-secondary-text">
          {t('findSupport.languageLabel')}
          <select
            data-testid="find-support-language"
            value={languageFilter}
            onChange={(event) => setLanguageFilter(event.target.value as LanguageFilter)}
            className="mt-1 block min-h-[48px] w-full rounded-md border border-outline bg-surface px-3 py-2 text-body-md text-on-surface"
          >
            <option value="all">{t('findSupport.all')}</option>
            {LANGUAGES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </Card>

      {state === 'ready' && cities.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('findSupport.cityLabel')}>
          <button
            type="button"
            onClick={() => setCity('all')}
            data-testid="find-support-city-all"
            aria-pressed={city === 'all'}
            className={[
              'press inline-flex min-h-[48px] items-center rounded-full border px-4 py-2 font-label text-label-md',
              city === 'all'
                ? 'border-transparent bg-primary font-semibold text-on-primary'
                : 'border-outline bg-surface-card text-on-surface',
            ].join(' ')}
          >
            {t('findSupport.all')}
          </button>
          {cities.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setCity(city === value ? 'all' : value)}
              data-testid={`find-support-city-${value.replaceAll(' ', '-')}`}
              aria-pressed={city === value}
              className={[
                'press inline-flex min-h-[48px] items-center rounded-full border px-4 py-2 font-label text-label-md',
                city === value
                  ? 'border-transparent bg-primary font-semibold text-on-primary'
                  : 'border-outline bg-surface-card text-on-surface',
              ].join(' ')}
            >
              {value}
            </button>
          ))}
        </div>
      )}

      {state === 'loading' && (
        <Card tone="white" data-testid="find-support-loading">
          <p className="text-body-md text-secondary-text">{t('common.loading')}</p>
        </Card>
      )}

      {state === 'error' && (
        <Card tone="rose" data-testid="find-support-error" className="space-y-3">
          <p className="text-body-md text-secondary-text">{t('findSupport.error')}</p>
          <Button
            variant="secondary"
            onClick={() => setReloadKey((value) => value + 1)}
            className="px-4 py-2"
          >
            {t('common.tryAgain')}
          </Button>
        </Card>
      )}

      {state === 'ready' && visible.length === 0 && (
        <EmptyState testId="find-support-empty" title={t('findSupport.empty')} />
      )}

      {state === 'ready' && visible.length > 0 && (
        <ul className="space-y-3">
          {visible.map((provider) => {
            const shelter = isShelter(provider)
            const phone = provider.phone ?? null

            return (
              <li key={provider.id} data-testid="provider-card">
                <Card tone="white" className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-title text-title-md text-on-surface">{provider.name}</h2>
                      {!phone && (
                        <p
                          data-testid="provider-no-phone"
                          className="mt-0.5 font-label text-label-md text-secondary-text"
                        >
                          {t('findSupport.noPhone')}
                        </p>
                      )}
                    </div>
                  </div>

                  {provider.description_text && (
                    <p className="text-body-md leading-relaxed text-secondary-text">
                      {provider.description_text}
                    </p>
                  )}

                  {(provider.services.length > 0 || provider.languages.length > 0) && (
                    <div className="flex flex-wrap gap-2">
                      {provider.services.map((service) => (
                        <span
                          key={service}
                          className="rounded-full bg-surface px-3 py-1 font-label text-label-md text-secondary-text"
                        >
                          {service.replaceAll('_', ' ')}
                        </span>
                      ))}
                      {provider.languages.map((item) => (
                        <span
                          key={item}
                          className="rounded-full bg-sage-tint px-3 py-1 font-label text-label-md text-on-surface"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  )}

                  {provider.hours && (
                    <p className="font-label text-label-md text-on-surface">
                      {t('findSupport.hours')}: {provider.hours}
                    </p>
                  )}

                  {shelter ? (
                    <p className="rounded-md border border-outline bg-surface px-3 py-2 text-label-md text-secondary-text">
                      {t('findSupport.askReferral')}
                    </p>
                  ) : (
                    provider.public_location && (
                      <p className="text-label-md text-secondary-text">
                        {t('findSupport.location')}: {provider.public_location}
                      </p>
                    )
                  )}

                  <div className="flex flex-wrap gap-2">
                    {phone && (
                      <a
                        data-testid="provider-call"
                        href={`tel:${phone}`}
                        className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-4 py-2 font-label text-label-lg font-semibold text-on-primary"
                      >
                        {t('findSupport.call')} {phone}
                      </a>
                    )}
                    {provider.website && (
                      <a
                        data-testid="provider-website"
                        href={provider.website}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-outline bg-surface px-4 py-2 font-label text-label-md text-on-surface"
                      >
                        {t('findSupport.website')}
                      </a>
                    )}
                    {!shelter && provider.public_location && (
                      <a
                        data-testid="provider-directions"
                        href={mapsUrl(provider.public_location)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-outline bg-surface px-4 py-2 font-label text-label-md text-on-surface"
                      >
                        {t('findSupport.directions')}
                      </a>
                    )}
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
