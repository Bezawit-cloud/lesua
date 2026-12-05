import { useState, type FormEvent } from 'react'
import { CheckIcon, LockIcon } from './Icons'
import { Button, Card } from './ui'
import {
  isValidPin,
  setUpGestureOnly,
  setUpWithPin,
  type PrivateEntryRecord,
} from '../lib/privateEntry'

type Step = 'choose' | 'pin' | 'confirm' | 'saved'

interface PrivateEntrySetupProps {
  mode: 'create' | 'change'
  onDone: (record: PrivateEntryRecord) => void
  onCancel: () => void
  t: (key: string) => string
}

export function PrivateEntrySetup({ mode, onDone, onCancel, t }: PrivateEntrySetupProps) {
  const [step, setStep] = useState<Step>(mode === 'change' ? 'pin' : 'choose')
  const [pin, setPin] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<PrivateEntryRecord | null>(null)
  const [busy, setBusy] = useState(false)

  function startPin() {
    setPin('')
    setConfirmation('')
    setError(null)
    setStep('pin')
  }

  async function saveGestureOnly() {
    setBusy(true)
    setError(null)
    try {
      const record = setUpGestureOnly()
      setSaved(record)
      setStep('saved')
    } catch {
      setError(t('private.setupFailed'))
    } finally {
      setBusy(false)
    }
  }

  async function submitPin(event: FormEvent) {
    event.preventDefault()
    setError(null)

    if (!isValidPin(pin)) {
      setError(t('private.pinInvalid'))
      return
    }
    if (step === 'pin') {
      setStep('confirm')
      return
    }
    if (pin !== confirmation) {
      setError(t('private.pinMismatch'))
      setConfirmation('')
      return
    }

    setBusy(true)
    try {
      const record = await setUpWithPin(pin)
      setSaved(record)
      setStep('saved')
    } catch {
      setError(t('private.setupFailed'))
    } finally {
      setBusy(false)
    }
  }

  if (step === 'saved' && saved) {
    return (
      <section data-testid="private-setup-saved" className="space-y-5">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-md bg-sage-tint text-on-surface">
            <CheckIcon className="h-5 w-5" />
          </span>
          <h1 className="font-headline text-headline-lg text-on-surface">{t('private.saved')}</h1>
        </div>
        <Card tone="peach">
          <p className="text-body-md leading-relaxed text-on-surface">
            {saved.method === 'pin' ? t('private.unlockHint') : t('private.gestureHint')}
          </p>
        </Card>
        <Button full onClick={() => onDone(saved)} data-testid="private-setup-done">
          {t('common.done')}
        </Button>
      </section>
    )
  }

  if (step === 'choose') {
    return (
      <section data-testid="private-setup-choose" className="space-y-5">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-md bg-sage-tint text-on-surface">
            <LockIcon className="h-5 w-5" />
          </span>
          <h1 className="font-headline text-headline-lg text-on-surface">
            {t('private.createTitle')}
          </h1>
        </div>
        <p className="text-body-md leading-relaxed text-secondary-text">{t('private.intro')}</p>

        <div className="space-y-2">
          <Button full onClick={startPin} data-testid="setup-pin-method">
            {t('private.setUpWithPin')}
          </Button>
          <Button
            full
            variant="secondary"
            onClick={saveGestureOnly}
            disabled={busy}
            data-testid="setup-gesture-method"
          >
            {t('private.gestureOnly')}
          </Button>
          <Button full variant="ghost" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
        </div>

        {error && (
          <p role="alert" className="text-label-md text-secondary-text">
            {error}
          </p>
        )}
      </section>
    )
  }

  return (
    <section data-testid="private-setup-pin" className="space-y-5">
      <h1 className="font-headline text-headline-lg text-on-surface">
        {mode === 'change' ? t('private.changeTitle') : t('private.pinTitle')}
      </h1>
      <p className="text-label-md text-secondary-text">{t('private.pinHint')}</p>

      <form onSubmit={submitPin} className="space-y-3">
        <Card tone="white">
          <label className="block">
            <span className="font-label text-label-md text-secondary-text">
              {step === 'pin' ? t('private.pinPlaceholder') : t('private.pinConfirm')}
            </span>
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              pattern="\d*"
              maxLength={6}
              value={step === 'pin' ? pin : confirmation}
              onChange={(event) => {
                const value = event.target.value.replace(/\D/g, '').slice(0, 6)
                if (step === 'pin') setPin(value)
                else setConfirmation(value)
              }}
              data-testid={step === 'pin' ? 'setup-pin' : 'setup-pin-confirm'}
              className="mt-1 w-full rounded-md border border-outline bg-surface px-4 py-3 font-mono text-mono-md tracking-[0.4em] text-on-surface"
            />
          </label>
        </Card>

        {error && (
          <p role="alert" className="text-label-md text-secondary-text">
            {error}
          </p>
        )}

        <Button full type="submit" disabled={busy} data-testid="setup-save">
          {step === 'pin' ? t('common.continue') : t('common.done')}
        </Button>
        <Button
          full
          variant="ghost"
          onClick={() => {
            if (step === 'confirm') setStep('pin')
            else onCancel()
          }}
        >
          {step === 'confirm' ? t('common.back') : t('common.cancel')}
        </Button>
      </form>
    </section>
  )
}
