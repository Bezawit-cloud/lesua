import { SimulatedBanner } from './SimulatedBanner'

interface FindSupportPlaceholderProps {
  t: (key: string) => string
  onBack: () => void
  onImmediateHelp: () => void
}

export function FindSupportPlaceholder({
  t,
  onBack,
  onImmediateHelp,
}: FindSupportPlaceholderProps) {
  return (
    <section data-testid="find-support" className="pb-8">
      <button type="button" onClick={onBack} className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface">
        {t('common.back')}
      </button>

      <SimulatedBanner text={t('home.demoBanner')} context="reporting" />

      <h1 className="mt-5 font-headline text-display-lg-mobile text-on-surface">{t('findSupport.title')}</h1>
      <p className="mt-2 text-base leading-relaxed text-secondary-text">{t('findSupport.body')}</p>
      <p className="mt-4 rounded-md border border-outline bg-surface px-4 py-3 text-body-md text-secondary-text">
        {t('findSupport.note')}
      </p>

      <button
        type="button"
        onClick={onImmediateHelp}
        data-testid="find-support-crisis"
        className="mt-4 min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary"
      >
        {t('helpReport.immediateTitle')}
      </button>
    </section>
  )
}
