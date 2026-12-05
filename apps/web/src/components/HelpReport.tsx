import type { ReactNode } from 'react'
import { SimulatedBanner } from './SimulatedBanner'
import { ChatIcon, HelpIcon, LockIcon } from './Icons'
import { Card } from './ui'

interface HelpReportProps {
  t: (key: string) => string
  onImmediateHelp: () => void
  onSubmitReport: () => void
  onStatus: () => void
  onBack: () => void
}

export function HelpReport({
  t,
  onImmediateHelp,
  onSubmitReport,
  onStatus,
  onBack,
}: HelpReportProps) {
  return (
    <section data-testid="help-report" className="space-y-4 pb-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
      >
        {t('helpReport.back')}
      </button>

      <SimulatedBanner text={t('home.demoBanner')} context="reporting" />

      <div className="space-y-1">
        <h1 className="font-headline text-display-lg-mobile text-on-surface">
          {t('helpReport.title')}
        </h1>
        <p className="text-body-md leading-relaxed text-secondary-text">{t('helpReport.intro')}</p>
      </div>

      <div className="space-y-3">
        <HubCard
          orange
          icon={<HelpIcon className="h-5 w-5" />}
          tone="bg-surface"
          title={t('helpReport.immediateTitle')}
          body={t('helpReport.immediateBody')}
          testId="help-immediate"
          onClick={onImmediateHelp}
        />
        <HubCard
          icon={<LockIcon className="h-5 w-5" />}
          tone="bg-surface-peach"
          title={t('helpReport.submitTitle')}
          body={t('helpReport.submitBody')}
          testId="help-submit-report"
          onClick={onSubmitReport}
          highlighted
        />
        <HubCard
          icon={<ChatIcon className="h-5 w-5" />}
          tone="bg-sage-tint"
          title={t('helpReport.status')}
          body={t('helpReport.statusBody')}
          testId="help-check-status"
          onClick={onStatus}
        />
      </div>

      <Card tone="white">
        <p className="text-label-md leading-relaxed text-secondary-text">{t('helpReport.roadmap')}</p>
      </Card>
    </section>
  )
}

function HubCard({
  icon,
  tone,
  title,
  body,
  testId,
  onClick,
  highlighted = false,
  orange = false,
}: {
  icon: ReactNode
  tone: string
  title: string
  body: string
  testId: string
  onClick: () => void
  highlighted?: boolean
  orange?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className={[
        'press flex min-h-[48px] w-full items-start gap-3 rounded-lg border p-4 text-left shadow-card transition-colors',
        orange
          ? 'border-transparent bg-primary hover:brightness-105'
          : 'border-outline bg-surface-card hover:bg-surface-peach',
        highlighted && !orange ? 'border-primary' : '',
      ].join(' ')}
    >
      <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${orange ? 'bg-surface' : tone}`}>
        <span className={orange ? 'text-on-primary' : 'text-on-surface'}>{icon}</span>
      </span>
      <span className="flex-1">
        <span className={`block font-title text-title-md ${orange ? 'text-on-primary' : 'text-on-surface'}`}>{title}</span>
        <span className={`mt-0.5 block text-label-md leading-relaxed ${orange ? 'text-on-primary' : 'text-secondary-text'}`}>
          {body}
        </span>
      </span>
    </button>
  )
}
