import { SpeakerIcon, StopIcon } from './Icons'
import { Button } from './ui'
import { useListen } from '../lib/useListen'
import type { Language } from '../i18n'

interface ListenButtonProps {
  /** The exact text this button reads aloud, in her language. */
  text: string
  language: Language
  label: string
  loadingLabel: string
  stopLabel: string
  /** The calm message shown when no audio path works on this device. */
  fallbackLabel: string
  testId?: string
  fallbackTestId?: string
  variant?: 'primary' | 'secondary' | 'peach' | 'sage' | 'rose' | 'ghost'
  className?: string
  disabled?: boolean
}

/**
 * The one Listen button used across the whole product. It never autoplays:
 * playback starts only inside the click handler, becomes Stop while playing,
 * and shows a calm inline message instead of failing silently.
 */
export function ListenButton({
  text,
  language,
  label,
  loadingLabel,
  stopLabel,
  fallbackLabel,
  testId,
  fallbackTestId,
  variant = 'secondary',
  className = '',
  disabled = false,
}: ListenButtonProps) {
  const { state, start, stop } = useListen()
  const playing = state === 'playing'
  const loading = state === 'loading'

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button
        variant={variant}
        onClick={() => {
          if (playing || loading) stop()
          else void start(text, language)
        }}
        disabled={disabled || loading}
        data-testid={testId}
        aria-pressed={playing}
        icon={playing ? <StopIcon className="h-4 w-4" /> : <SpeakerIcon className="h-4 w-4" />}
        className={className}
      >
        {loading ? loadingLabel : playing ? stopLabel : label}
      </Button>
      {state === 'error' && (
        <p
          role="status"
          data-testid={fallbackTestId}
          className="max-w-prose font-label text-label-md leading-relaxed text-secondary-text"
        >
          {fallbackLabel}
        </p>
      )}
    </span>
  )
}
