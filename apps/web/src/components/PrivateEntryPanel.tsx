import { useState } from 'react'
import type { PrivateEntryRecord } from '../lib/privateEntry'

interface PrivateEntryPanelProps {
  entry: PrivateEntryRecord
  t: (key: string) => string
  onSetUp: () => void
  onChangePin: () => void
  onTurnOff: () => void
  onBack: () => void
}

export function PrivateEntryPanel({
  entry,
  t,
  onSetUp,
  onChangePin,
  onTurnOff,
  onBack,
}: PrivateEntryPanelProps) {
  const [confirmOff, setConfirmOff] = useState(false)
  const isSetUp = entry.status === 'set_up'

  return (
    <section data-testid="private-entry-panel" className="pb-8">
      <button type="button" onClick={onBack} className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface">
        {t('common.back')}
      </button>

      <h1 className="mt-3 font-headline text-display-lg-mobile text-on-surface">{t('private.title')}</h1>
      <p className="mt-2 text-base leading-relaxed text-secondary-text">{t('private.intro')}</p>

      <p className="mt-4 rounded-md border border-outline bg-surface px-4 py-3 text-body-md text-secondary-text">
        {t('private.methodLabel')}:{' '}
        {isSetUp
          ? entry.method === 'pin'
            ? t('private.methodPin')
            : t('private.methodGesture')
          : t('private.statusOff')}
      </p>

      <div className="mt-5 space-y-2">
        {!isSetUp && (
          <button
            type="button"
            onClick={onSetUp}
            data-testid="private-entry-setup"
            className="w-full rounded-xl bg-primary px-4 py-3 text-on-surface"
          >
            {t('private.setUpNow')}
          </button>
        )}

        {isSetUp && entry.method === 'pin' && (
          <button
            type="button"
            onClick={onChangePin}
            data-testid="private-entry-change-pin"
            className="w-full rounded-lg border border-outline bg-surface-card px-4 py-3"
          >
            {t('private.changePin')}
          </button>
        )}

        {isSetUp && !confirmOff && (
          <button
            type="button"
            onClick={() => setConfirmOff(true)}
            data-testid="private-entry-turn-off"
            className="w-full rounded-xl border border-outline bg-rose-tint px-4 py-3 text-on-surface"
          >
            {t('private.turnOff')}
          </button>
        )}

        {confirmOff && (
          <div className="rounded-xl border border-outline bg-rose-tint p-4">
            <p className="font-label text-label-md font-medium text-on-surface">{t('private.turnOffConfirm')}</p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmOff(false)}
                className="min-h-[48px] flex-1 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOff(false)
                  onTurnOff()
                }}
                data-testid="private-entry-turn-off-confirm"
                className="min-h-[48px] flex-1 rounded-full border border-outline bg-rose-tint px-4 py-2 font-label text-label-md text-on-surface"
              >
                {t('private.yesTurnOff')}
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="mt-4 font-label text-label-md leading-relaxed text-secondary-text">{t('private.gestureHint')}</p>
    </section>
  )
}
