import type { ChangeEvent } from 'react'
import { LANGUAGES, type Language } from '../i18n'

interface LanguageSwitcherProps {
  language: Language
  onChange: (language: Language) => void
  label: string
  previewLabel: string
  compact?: boolean
}

export function LanguageSwitcher({
  language,
  onChange,
  label,
  previewLabel,
  compact = false,
}: LanguageSwitcherProps) {
  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    onChange(event.target.value as Language)
  }

  return (
    <label className="flex items-center gap-2 font-label text-label-md text-secondary-text">
      <span className="sr-only">{label}</span>
      <select
        aria-label={label}
        value={language}
        onChange={handleChange}
        className={[
          'min-h-[48px] rounded-full border border-outline bg-surface-card px-3 text-on-surface',
          compact ? 'py-1 font-label text-label-md' : 'py-2 text-body-md',
        ].join(' ')}
      >
        {LANGUAGES.map((option) => (
          <option key={option.code} value={option.code}>
            {option.label}
            {option.preview ? ` (${previewLabel})` : ''}
          </option>
        ))}
      </select>
    </label>
  )
}
