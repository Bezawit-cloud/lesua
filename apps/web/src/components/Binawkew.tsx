import { useCallback, useEffect, useState } from 'react'
import { SpeakerIcon } from './Icons'
import { StudentBooks } from './CoverArt'
import { Button, Card, ScreenHeader } from './ui'
import { ListenButton } from './ListenButton'
import type { Language } from '../i18n'
import {
  overrideIdFromSearch,
  resolveBinawkewCard,
  rotationDisabled,
  type BinawkewCard,
} from '../lib/binawkew'

interface BinawkewProps {
  language: Language
  t: (key: string) => string
  startWithCurrent: boolean
  onBack: () => void
}

function isStory(card: BinawkewCard | null): boolean {
  return card?.kind === 'story'
}

/**
 * One Binawkew card per 3-hour Addis slot. The pool is fetched on app open
 * and when the tab returns to the foreground; there are no timers and no
 * polling. Demo overrides: ?card=<id> with ?demo=full, or rotation off.
 */
export function Binawkew({ language, t, onBack }: BinawkewProps) {
  const [card, setCard] = useState<BinawkewCard | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [expanded, setExpanded] = useState(false)

  const load = useCallback(async () => {
    const override = overrideIdFromSearch(window.location.search, window.location.search.includes('demo=full'))
    try {
      const resolved = await resolveBinawkewCard(language, {
        rotationOff: rotationDisabled(),
        overrideId: override,
      })
      setCard(resolved)
      setLoadError(false)
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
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

  return (
    <section data-testid="binawkew" className="space-y-4 pb-8">
      <ScreenHeader
        onBack={onBack}
        backLabel={t('binawkew.backHome')}
        backTestId="binawkew-home-back"
        title={t('binawkew.title')}
      />

      {loading && (
        <Card tone="white">
          <p className="text-body-md text-secondary-text">{t('binawkew.loading')}</p>
        </Card>
      )}
      {loadError && (
        <Card tone="rose">
          <p role="alert" className="text-body-md text-secondary-text">
            {t('binawkew.error')}
          </p>
        </Card>
      )}

      {card && (
        <article data-testid="binawkew-card">
          <Card tone="white" className="space-y-3 p-5 shadow-soft">
            <StudentBooks
              className="h-28 w-full rounded-md border border-outline"
              alt={t('illustration.books')}
            />
            <h2 className="font-headline text-headline-md text-on-surface">{card.title}</h2>
            <p className="text-body-lg leading-relaxed text-on-surface">{card.card_text}</p>

            {isStory(card) && card.motivation !== '' && (
              <div
                data-testid="binawkew-motivation"
                className="rounded-lg bg-sage-tint p-3"
              >
                <p className="font-label text-label-md font-medium text-on-surface">
                  {t('binawkew.noteLabel')}
                </p>
                <p className="mt-1 text-body-md leading-relaxed text-on-surface">
                  {card.motivation}
                </p>
              </div>
            )}

            {expanded && (
              <p data-testid="binawkew-detail" className="text-body-md leading-relaxed text-secondary-text">
                {card.detail_text}
              </p>
            )}
            <Button
              variant="secondary"
              onClick={() => setExpanded((value) => !value)}
              data-testid="binawkew-read-more"
              className="px-4 py-2"
            >
              {expanded ? t('common.back') : t('binawkew.readMore')}
            </Button>

            <span className="flex flex-col items-start gap-1">
              <ListenButton
                text={card.card_text}
                language={language}
                label={t('common.listen')}
                loadingLabel={t('common.loading')}
                stopLabel={t('assistant.stop')}
                fallbackLabel={t('common.audioUnavailable')}
                testId="binawkew-listen"
                fallbackTestId="binawkew-audio-unavailable"
              />
              <p className="text-label-md leading-relaxed text-secondary-text">
                {t('binawkew.listenHint')}
              </p>
            </span>

            {card.source_url && (
              <p data-testid="binawkew-source" className="text-label-md text-secondary-text">
                {t('binawkew.sourceLabel')}{' '}
                <a
                  href={card.source_url ?? '#'}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex min-h-[48px] items-center gap-1 font-label text-label-md text-primary underline"
                >
                  {card.source_note}
                </a>
              </p>
            )}
          </Card>
        </article>
      )}
    </section>
  )
}
