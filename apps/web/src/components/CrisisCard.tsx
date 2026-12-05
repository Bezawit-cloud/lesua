import { useEffect, useState } from 'react'
import { HelpIcon } from './Icons'
import { Button, Card, Chip, VoiceButton } from './ui'
import type { Language } from '../i18n'
import {
  crisisNumbersFromProviders,
  loadCrisisNumbers,
  readCachedCrisisProviders,
  type CrisisNumber,
} from '../lib/crisisProviders'

interface CrisisCardProps {
  language: Language
  onBack: () => void
  t: (key: string) => string
}

/**
 * Crisis card. Numbers come only from the confirmed records marked
 * crisis_card=true. The last successful response is
 * cached in localStorage, and the service worker caches the endpoint too, so
 * the card still works offline.
 */
export function CrisisCard({ language, onBack, t }: CrisisCardProps) {
  const [numbers, setNumbers] = useState<CrisisNumber[]>(() =>
    crisisNumbersFromProviders(readCachedCrisisProviders()),
  )

  useEffect(() => {
    let active = true
    loadCrisisNumbers(language)
      .then((next) => {
        if (active) setNumbers(next)
      })
      .catch(() => {
        // Offline or the API is unavailable: keep the cached numbers.
      })
    return () => {
      active = false
    }
  }, [language])

  function speak() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const text = [
      t('crisis.title'),
      numbers.length === 0 ? t('crisis.noneTitle') : '',
      numbers.length === 0 ? t('crisis.noneBody') : '',
      ...numbers.map((item) => item.label),
      ...numbers.map((item) => item.number),
    ]
      .filter(Boolean)
      .join('. ')
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = language === 'am' ? 'am-ET' : 'en-US'
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
  }

  return (
    <section data-testid="crisis-card" className="space-y-4 pb-8">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-md bg-rose-tint text-on-surface">
          <HelpIcon className="h-6 w-6" />
        </span>
        <h1 className="font-headline text-display-lg-mobile text-on-surface">{t('crisis.title')}</h1>
      </div>

      <p className="text-body-md leading-relaxed text-secondary-text">{t('crisis.body')}</p>

      <Chip tone="sage">{t('crisis.offlineReady')}</Chip>

      {numbers.length === 0 ? (
        <Card tone="white" className="p-5">
          <h2 data-testid="crisis-empty" className="font-title text-title-md text-on-surface">
            {t('crisis.noneTitle')}
          </h2>
          <p className="mt-2 text-body-md leading-relaxed text-secondary-text">
            {t('crisis.noneBody')}
          </p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {numbers.map((item) => (
            <li key={item.id} data-testid="crisis-number">
              <Card tone="white" className="space-y-2">
                <p className="font-title text-title-md text-on-surface">{item.label}</p>
                <a
                  href={`tel:${item.number}`}
                  className="inline-flex min-h-[48px] items-center rounded-full bg-primary px-4 py-2 font-label text-label-lg font-semibold text-on-primary"
                >
                  {t('crisis.call')} {item.number}
                </a>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <p className="text-label-md leading-relaxed text-secondary-text">{t('crisis.why')}</p>
      <p className="text-label-md leading-relaxed text-secondary-text">{t('crisis.limits')}</p>

      <div className="flex flex-wrap gap-2">
        <VoiceButton label={t('common.listen')} onClick={speak} />
        <Button variant="secondary" onClick={onBack} data-testid="crisis-back">
          {t('crisis.back')}
        </Button>
      </div>
    </section>
  )
}
