import type { ReactNode } from 'react'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Logo } from './Logo'
import { CloseIcon, DoorIcon, HelpIcon, LockIcon } from './Icons'
import type { Language } from '../i18n'

interface FullHeaderProps {
  language: Language
  onLanguageChange: (language: Language) => void
  onHelp: () => void
  onPrivacy: () => void
  onSwitchCover?: () => void
  onQuickExit: () => void
  t: (key: string) => string
}

export function FullHeader({
  language,
  onLanguageChange,
  onHelp,
  onPrivacy,
  onSwitchCover,
  onQuickExit,
  t,
}: FullHeaderProps) {
  return (
    <header className="border-b border-outline bg-surface">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 pt-3">
        <div className="flex items-center gap-2">
          <Logo loading="eager" />
          <span className="font-headline text-title-md text-on-surface">{t('app.name')}</span>
        </div>
        <LanguageSwitcher
          language={language}
          onChange={onLanguageChange}
          label={t('language.label')}
          previewLabel={t('language.preview')}
          compact
        />
      </div>

      <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-1 px-3 pb-2 pt-2">
        <button
          type="button"
          onClick={onPrivacy}
          data-testid="privacy-chip"
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full border border-outline bg-sage-tint px-3 py-1.5 font-label text-label-md text-on-surface"
        >
          <LockIcon className="h-4 w-4" />
          {t('privacy.chip')}
        </button>
        <HeaderAction icon={<HelpIcon className="h-4 w-4" />} label={t('help.button')} onClick={onHelp} />
        {onSwitchCover && (
          <HeaderAction
            icon={<DoorIcon className="h-4 w-4" />}
            label={t('privacy.switchCover')}
            onClick={onSwitchCover}
            testId="switch-to-cover"
          />
        )}
        <HeaderAction
          icon={<CloseIcon className="h-4 w-4" />}
          label={t('common.close')}
          onClick={onQuickExit}
          testId="quick-exit"
        />
      </div>
    </header>
  )
}

function HeaderAction({
  icon,
  label,
  onClick,
  testId,
}: {
  icon: ReactNode
  label: string
  onClick: () => void
  testId?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className="inline-flex min-h-[48px] items-center gap-1 rounded-full border border-outline bg-surface-card px-3 py-1.5 font-label text-label-md text-on-surface transition-colors hover:bg-surface-peach"
    >
      {icon}
      {label}
    </button>
  )
}
