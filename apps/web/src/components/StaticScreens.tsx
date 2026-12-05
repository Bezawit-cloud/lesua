interface StaticScreenProps {
  t: (key: string) => string
  onBack: () => void
}

export function Under18Stop({ t, onBack }: StaticScreenProps) {
  return (
    <section data-testid="under18-screen" className="pb-8">
      <button type="button" onClick={onBack} className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface">
        {t('common.back')}
      </button>
      <h1 className="mt-3 font-headline text-display-lg-mobile text-on-surface">{t('under18.title')}</h1>
      <p className="mt-2 text-body-md leading-relaxed text-secondary-text">{t('under18.body')}</p>
      <div className="mt-4 rounded-lg border border-outline bg-surface-card p-4">
        <p className="text-body-md leading-relaxed">{t('under18.child')}</p>
        <p className="mt-3 text-body-md leading-relaxed text-secondary-text">{t('under18.roadmap')}</p>
        <p className="mt-3 font-label text-label-md text-secondary-text">{t('under18.noNumbers')}</p>
      </div>
    </section>
  )
}

export function TelegramHonesty({ t, onBack }: StaticScreenProps) {
  return (
    <section data-testid="telegram-screen" className="pb-8">
      <button type="button" onClick={onBack} className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface">
        {t('common.back')}
      </button>
      <h1 className="mt-3 font-headline text-display-lg-mobile text-on-surface">{t('telegram.title')}</h1>
      <p className="mt-2 text-body-md leading-relaxed text-secondary-text">{t('telegram.body')}</p>
      <ul className="mt-4 space-y-3 text-body-md leading-relaxed text-secondary-text">
        <li className="rounded-lg border border-outline bg-surface-card p-3">{t('telegram.archive')}</li>
        <li className="rounded-lg border border-outline bg-surface-card p-3">
          {t('telegram.quickExit')}
        </li>
        <li className="rounded-lg border border-outline bg-surface-card p-3">{t('telegram.limits')}</li>
      </ul>
    </section>
  )
}
