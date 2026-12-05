import { useCallback, useEffect, useState } from 'react'
import type { Language } from '../i18n'
import {
  overrideIdFromSearch,
  resolveBinawkewCard,
  rotationDisabled,
  type BinawkewCard,
} from '../lib/binawkew'
import { Card } from './ui'
import { ListenButton } from './ListenButton'

interface BinawkewHomeCardProps {
  language: Language
  t: (key: string) => string
  onReadMore: () => void
}

/**
 * The home card shows the same card the Binawkew screen shows in this
 * 3-hour Addis slot. Deterministic, no timers; refetched on foreground.
 */
export function BinawkewHomeCard({ language, t, onReadMore }: BinawkewHomeCardProps) {
  const [card, setCard] = useState<BinawkewCard | null>(null)

  const load = useCallback(async () => {
    const override = overrideIdFromSearch(window.location.search, window.location.search.includes('demo=full'))
    try {
      setCard(await resolveBinawkewCard(language, { rotationOff: rotationDisabled(), overrideId: override }))
    } catch {
      setCard(null)
    }
  }, [language])

  useEffect(() => {
    void load()
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [load])

  if (!card) return null

  return (
    <Card testId="home-binawkew" tone="white" className="space-y-3">
      <p className="font-title text-title-md text-on-surface">{card.title}</p>
      <p className="text-body-md leading-relaxed text-on-surface">{card.card_text}</p>
      <div className="flex flex-wrap items-center gap-2">
        <ListenButton
          text={card.card_text}
          language={language}
          label={t('common.listen')}
          loadingLabel={t('common.loading')}
          stopLabel={t('assistant.stop')}
          fallbackLabel={t('common.audioUnavailable')}
          testId="home-binawkew-listen"
          fallbackTestId="home-binawkew-listen-fallback"
        />
        <button
          type="button"
          onClick={onReadMore}
          data-testid="home-binawkew-read-more"
          className="press inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
        >
          {t('binawkew.readMore')}
        </button>
      </div>
    </Card>
  )
}
