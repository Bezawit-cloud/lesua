import { Button } from './ui'

interface UnlockHintProps {
  t: (key: string) => string
  onTry: () => void
  onDismiss: () => void
}

/** Shown once after setup. It is not a reminder banner and never returns. */
export function UnlockHint({ t, onTry, onDismiss }: UnlockHintProps) {
  return (
    <div
      role="status"
      data-testid="unlock-hint"
      className="mb-4 rounded-lg border border-outline bg-sage-tint p-4"
    >
      <p className="text-body-md leading-relaxed text-on-surface">{t('private.unlockHint')}</p>
      <div className="mt-3 flex gap-2">
        <Button onClick={onTry} data-testid="unlock-hint-try" className="px-4 py-2">
          {t('private.tryIt')}
        </Button>
        <Button variant="secondary" onClick={onDismiss} data-testid="unlock-hint-dismiss" className="px-4 py-2">
          {t('private.dismissHint')}
        </Button>
      </div>
    </div>
  )
}
