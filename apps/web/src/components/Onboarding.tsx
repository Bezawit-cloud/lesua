import { useState } from 'react'
import { LANGUAGES, type Language } from '../i18n'
import { ChatIcon, CloseIcon, DoorIcon, HelpIcon, LockIcon, SparkIcon, UserIcon } from './Icons'
import { Logo } from './Logo'
import { Button, Card } from './ui'
import { ListenButton } from './ListenButton'

interface StepProps {
  t: (key: string) => string
}

export function LanguageStep({
  language,
  onLanguageChange,
  onContinue,
  onHelp,
  onClose,
  t,
}: StepProps & {
  language: Language
  onLanguageChange: (language: Language) => void
  onContinue: () => void
  onHelp: () => void
  onClose: () => void
}) {
  return (
    <section
      data-testid="onboarding-language"
      className="flex h-full flex-col justify-center gap-1.5 pt-1"
    >
      {/* Top header bar */}
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          <Logo className="h-9 w-9" />
          <span className="font-headline text-title-md text-on-surface">{t('app.name')}</span>
        </span>
        <span className="flex items-center gap-2">
          <button
            type="button"
            onClick={onHelp}
            data-testid="welcome-help"
            className="press inline-flex min-h-[44px] items-center gap-1 rounded-full border border-outline bg-surface-card px-3 py-2 font-label text-label-md text-on-surface"
          >
            <HelpIcon className="h-4 w-4" />
            {t('help.button')}
          </button>
          <button
            type="button"
            onClick={onClose}
            data-testid="quick-exit"
            className="press inline-flex min-h-[44px] items-center gap-1 rounded-full bg-on-surface px-3 py-2 font-label text-label-md text-surface"
          >
            <CloseIcon className="h-4 w-4" />
            {t('common.close')}
          </button>
        </span>
      </div>

      {/* Privacy banner */}
      <p
        data-testid="welcome-privacy"
        className="flex items-center justify-center gap-2 rounded-lg bg-sage-tint px-3 py-2 font-label text-label-md text-on-surface"
      >
        <LockIcon className="h-4 w-4" />
        {t('privacy.welcomeNote')}
      </p>

      {/* Branding */}
      <div className="flex justify-center">
        <Logo size="xl" loading="eager" alt={t('app.name')} />
      </div>
      <div className="space-y-1 text-center">
        <h1 className="font-headline text-display-lg-mobile leading-snug text-on-surface">
          {t('welcome.headline')}
        </h1>
        <p className="font-title text-title-md text-secondary-text">{t('welcome.lead')}</p>
      </div>

      {/* Feature list card */}
      <div className="space-y-1 rounded-lg border border-outline bg-surface-card p-2 shadow-card [@media(max-height:699px)]:hidden">
        {[
          { key: 'welcome.point1', icon: <ChatIcon className="h-5 w-5" />, tone: 'bg-surface-peach' },
          { key: 'welcome.point2', icon: <HelpIcon className="h-5 w-5" />, tone: 'bg-sage-tint' },
          { key: 'welcome.point3', icon: <SparkIcon className="h-5 w-5" />, tone: 'bg-surface-peach' },
        ].map((point, index) => (
          <div
            key={point.key}
            className={`flex items-center gap-3 rounded-lg px-3 py-3 ${index > 0 ? 'border-t border-outline' : ''}`}
          >
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-on-surface ${point.tone}`}>
              {point.icon}
            </span>
            <p className="min-w-0 flex-1 font-label text-label-lg leading-snug text-on-surface">{t(point.key)}</p>
          </div>
        ))}
      </div>

      {/* Reassuring highlight */}
      <div className="rounded-3xl border border-outline bg-surface-peach p-4 text-center shadow-soft">
        <p className="font-title text-title-md leading-relaxed text-on-surface">
          {t('welcome.promise')}
        </p>
      </div>

      <ListenButton
        text={t('welcome.promise')}
        language={language}
        label={t('common.listen')}
        loadingLabel={t('common.loading')}
        stopLabel={t('assistant.stop')}
        fallbackLabel={t('common.audioUnavailable')}
        testId="welcome-listen"
        fallbackTestId="welcome-listen-fallback"
        className="[@media(max-height:700px)]:hidden"
      />

      {/* Language selection */}
      <p className="text-center font-label text-label-md font-medium text-secondary-text">
        {t('onboard.chooseLanguage')}
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        {LANGUAGES.map((option) => {
          const selected = option.code === language
          return (
            <button
              key={option.code}
              type="button"
              onClick={() => onLanguageChange(option.code)}
              aria-pressed={selected}
              data-testid={`language-${option.code}`}
              className={[
                'press flex min-h-[48px] items-center gap-3 rounded-2xl border px-3 py-2.5 text-left font-label text-label-lg transition-colors',
                selected
                  ? 'border-primary bg-primary font-semibold text-on-primary shadow-soft'
                  : 'border-outline bg-surface-card text-on-surface hover:bg-surface-peach',
              ].join(' ')}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${selected ? 'border-on-primary' : 'border-outline'}`}
              >
                {selected && <span className="h-2.5 w-2.5 rounded-full bg-on-primary" />}
              </span>
              <span className="min-w-0">
                <span className="block truncate">{option.label}</span>
                {option.preview && (
                  <span className="block font-label text-label-md text-secondary-text">
                    {t('language.preview')}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>

      <Button
        full
        onClick={onContinue}
        data-testid="onboarding-language-continue"
      >
        {t('welcome.continue')}
      </Button>
    </section>
  )
}

export function PromisesStep({
  language,
  onContinue,
  t,
}: StepProps & { language: Language; onContinue: () => void }) {
  const promises = [
    { key: 'onboard.promise1', icon: <ChatIcon className="h-5 w-5" />, tone: 'bg-sage-tint' },
    { key: 'onboard.promise2', icon: <DoorIcon className="h-5 w-5" />, tone: 'bg-surface-peach' },
    { key: 'onboard.promise3', icon: <UserIcon className="h-5 w-5" />, tone: 'bg-sage-tint' },
  ]

  return (
    <section data-testid="onboarding-promises" className="space-y-5">
      <h1 className="font-headline text-display-lg-mobile text-on-surface">
        {t('onboard.promisesTitle')}
      </h1>

      <Card tone="white" className="space-y-3 p-5">
        <h2 className="font-title text-title-md text-on-surface">{t('onboard.promisesTitle')}</h2>

        <ul className="space-y-3">
          {promises.map((promise, index) => (
            <li
              key={promise.key}
              className="flex items-start gap-3 rounded-lg bg-surface p-3 shadow-card"
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-on-surface ${promise.tone}`}
              >
                {promise.icon}
              </span>
              <p className="min-w-0 flex-1 text-body-lg leading-relaxed text-on-surface">
                {t(promise.key)}
              </p>
              <ListenButton
                text={t(promise.key)}
                language={language}
                label={t('common.listen')}
                loadingLabel={t('common.loading')}
                stopLabel={t('assistant.stop')}
                fallbackLabel={t('common.audioUnavailable')}
                testId={`promise-listen-${index + 1}`}
                fallbackTestId={`promise-listen-fallback-${index + 1}`}
                className="min-h-[48px] shrink-0 px-3 py-2 font-label text-label-md"
              />
            </li>
          ))}
        </ul>
      </Card>

      <p className="text-label-md leading-relaxed text-secondary-text">
        {t('onboard.promisesBody')}
      </p>

      <Button full onClick={onContinue} data-testid="onboarding-promises-continue">
        {t('common.continue')}
      </Button>
    </section>
  )
}

export function PrivateEntryChoice({
  onSetUpNow,
  onNotNow,
  onDecline,
  t,
}: StepProps & {
  onSetUpNow: () => void
  onNotNow: () => void
  onDecline: () => void
}) {
  return (
    <section data-testid="onboarding-private" className="space-y-5">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-md bg-sage-tint text-on-surface">
          <LockIcon className="h-5 w-5" />
        </span>
        <h1 className="font-headline text-headline-lg text-on-surface">{t('private.title')}</h1>
      </div>
      <p className="text-body-md leading-relaxed text-secondary-text">{t('private.intro')}</p>

      <div className="space-y-2">
        <Button full onClick={onSetUpNow} data-testid="private-set-up-now">
          {t('private.setUpNow')}
        </Button>
        <Button full variant="secondary" onClick={onNotNow} data-testid="private-not-now">
          {t('private.notNow')}
        </Button>
        <Button full variant="ghost" onClick={onDecline} data-testid="private-decline">
          {t('private.decline')}
        </Button>
      </div>

      <p className="text-label-md leading-relaxed text-secondary-text">{t('private.choiceHint')}</p>
    </section>
  )
}

export function TelegramNoteStep({
  onHideNow,
  onLater,
  t,
}: StepProps & { onHideNow: () => void; onLater: () => void }) {
  return (
    <section data-testid="onboarding-telegram" className="space-y-5">
      <h1 className="font-headline text-headline-lg text-on-surface">
        {t('onboard.telegramTitle')}
      </h1>
      <Card tone="peach" className="space-y-2">
        <p className="text-body-md leading-relaxed text-on-surface">{t('onboard.telegramBody')}</p>
        <p className="text-label-md text-secondary-text">{t('onboard.noteOnce')}</p>
      </Card>

      <div className="space-y-2">
        <Button full onClick={onHideNow} data-testid="telegram-hide-now">
          {t('onboard.hideNow')}
        </Button>
        <Button full variant="secondary" onClick={onLater} data-testid="telegram-later">
          {t('onboard.later')}
        </Button>
      </div>
    </section>
  )
}
