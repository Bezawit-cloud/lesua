import { DoorIcon, LockIcon, CloseIcon } from './Icons'
import { Button } from './ui'

interface PrivacySheetProps {
  onClose: () => void
  onQuickExit: () => void
  onSwitchCover?: () => void
  onClearSession: () => void
  t: (key: string) => string
}

export function PrivacySheet({
  onClose,
  onQuickExit,
  onSwitchCover,
  onClearSession,
  t,
}: PrivacySheetProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-on-surface/40 p-4 sm:items-center"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('privacy.title')}
        data-testid="privacy-sheet"
        className="w-full max-w-md rounded-lg border border-outline bg-surface-card p-5 shadow-soft"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-on-surface">{t('privacy.title')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-secondary-text hover:bg-surface-peach"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={onQuickExit}
            data-testid="privacy-quick-exit"
            className="flex min-h-[48px] w-full items-center gap-3 rounded-md border border-outline bg-surface px-4 py-3 text-left"
          >
            <CloseIcon className="h-5 w-5 text-on-surface" />
            <span className="font-label text-label-lg text-on-surface">{t('privacy.quickExit')}</span>
          </button>

          {onSwitchCover && (
            <button
              type="button"
              onClick={onSwitchCover}
              data-testid="privacy-switch-cover"
              className="flex min-h-[48px] w-full items-center gap-3 rounded-md border border-outline bg-surface px-4 py-3 text-left"
            >
              <DoorIcon className="h-5 w-5 text-primary" />
              <span className="font-label text-label-lg text-on-surface">{t('privacy.switchCover')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClearSession}
            data-testid="privacy-clear-session"
            className="flex min-h-[48px] w-full items-center gap-3 rounded-md border border-outline bg-surface px-4 py-3 text-left"
          >
            <LockIcon className="h-5 w-5 text-on-surface" />
            <span className="font-label text-label-lg text-on-surface">{t('privacy.clearSession')}</span>
          </button>
        </div>

        <p className="mt-4 text-label-md leading-relaxed text-secondary-text">{t('privacy.note')}</p>
      </div>
    </div>
  )
}
