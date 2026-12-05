import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { CrisisCard } from './CrisisCard'
import { Under18Stop } from './StaticScreens'
import { SimulatedBanner } from './SimulatedBanner'
import { ListenButton } from './ListenButton'
import {
  ChatIcon,
  CheckIcon,
  ChevronIcon,
  EraserIcon,
  GlobeIcon,
  HelpIcon,
  LockIcon,
  SparkIcon,
  SpeakerIcon,
  UserIcon,
  WarningIcon,
} from './Icons'
import { LANGUAGES, type Language } from '../i18n'
import {
  ADULT_AGE_GROUPS,
  NEEDS,
  allNeedsConsented,
  beginEdit,
  buildSubmitPayload,
  createFlow,
  fieldsForDraft,
  nextStep,
  previousStep,
  toggleConsent,
  toggleNeed,
  withAge,
  withContact,
  withDanger,
  withDescription,
  withLanguage,
  type AgeGroup,
  type FlowState,
  type Need,
  type Step,
} from '../lib/reportFlow'
import {
  ApiError,
  SIMULATED_RECIPIENT_NAME,
  fetchProviders,
  selectRecipient,
  submitReport,
  type Provider,
} from '../lib/reportApi'
import { setCaseCode, setDraft } from '../lib/session'

interface ReportFlowProps {
  language: Language
  t: (key: string) => string
  onCancel: () => void
  onSubmitted: (caseCode: string) => void
  onOpenStatus: () => void
  onHome: () => void
}

const AGE_LABEL_KEY: Record<AgeGroup, string> = {
  '18-24': 'report.age.18to24',
  '25-34': 'report.age.25to34',
  '35-44': 'report.age.35to44',
  '45-54': 'report.age.45to54',
  '55+': 'report.age.55plus',
  under_18: 'report.age.under18',
}

const STEP_ICON: Partial<Record<Step, ReactNode>> = {
  intro: <LockIcon className="h-6 w-6" />,
  age: <UserIcon className="h-6 w-6" />,
  danger: <HelpIcon className="h-6 w-6" />,
  language: <GlobeIcon className="h-6 w-6" />,
  needs: <SparkIcon className="h-6 w-6" />,
  contact: <ChatIcon className="h-6 w-6" />,
  description: <EraserIcon className="h-6 w-6" />,
  readback: <CheckIcon className="h-6 w-6" />,
  consent: <LockIcon className="h-6 w-6" />,
  pin: <LockIcon className="h-6 w-6" />,
}

export function needLabel(t: (key: string) => string, need: Need | string): string {
  const known = [...NEEDS, 'information'] as ReadonlyArray<string>
  if (known.includes(need)) return t(`report.need.${need}`)
  return t('report.need.medical')
}

export function statusLabel(t: (key: string) => string, status: string): string {
  const known = ['submitted', 'received', 'in_progress', 'referred', 'closed', 'withdrawn']
  return known.includes(status) ? t(`status.${status}`) : t('status.unknown')
}

export function fieldLabel(t: (key: string) => string, field: string): string {
  const known = [
    'age_group',
    'need_summary',
    'safe_contact',
    'need',
    'language',
    'contact_preference',
  ]
  return known.includes(field) ? t(`report.field.${field}`) : t('report.field.unknown')
}

export function recipientLabel(
  t: (key: string) => string,
  provider: { name: string } | null,
): string {
  if (!provider) return t('report.recipient.simulated')
  return provider.name.trim().toLowerCase() === SIMULATED_RECIPIENT_NAME.toLowerCase()
    ? t('report.recipient.simulated')
    : provider.name
}

interface StepShellProps {
  icon: ReactNode
  title: string
  body?: string
  testId: string
  t: (key: string) => string
  banner: ReactNode
  onBack?: () => void
  onSkip?: () => void
  children: ReactNode
  footer?: ReactNode
}

function StepShell({
  icon,
  title,
  body,
  testId,
  t,
  banner,
  onBack,
  onSkip,
  children,
  footer,
}: StepShellProps) {
  return (
    <section data-testid={testId} className="pb-8">
      {banner}
      <div className="mt-4 flex items-center gap-2 text-primary">
        <span aria-hidden="true">{icon}</span>
        <h1 className="font-headline text-display-lg-mobile text-on-surface leading-snug text-on-surface">{title}</h1>
      </div>
      {body && <p className="mt-2 text-body-md leading-relaxed text-secondary-text">{body}</p>}
      <div className="mt-5">{children}</div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            data-testid="report-back"
            className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
          >
            {t('common.back')}
          </button>
        )}
        {footer}
        {onSkip && (
          <button
            type="button"
            onClick={onSkip}
            data-testid="report-skip"
            className="rounded-xl px-3 py-2 inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
          >
            {t('common.skip')}
          </button>
        )}
      </div>
    </section>
  )
}

function ChoiceButton({
  label,
  selected,
  testId,
  onClick,
}: {
  label: string
  selected?: boolean
  testId: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      aria-pressed={selected}
      className={
        selected
          ? 'rounded-xl border border-primary bg-sage-tint px-4 py-3 text-left font-label text-label-lg font-medium'
          : 'rounded-lg border border-outline bg-surface-card px-4 py-3 text-left font-label text-label-md'
      }
    >
      {label}
    </button>
  )
}

export function ReportFlow({
  language,
  t,
  onCancel,
  onSubmitted,
  onOpenStatus,
  onHome,
}: ReportFlowProps) {
  const [flow, setFlow] = useState<FlowState>(() => createFlow(language))
  const [provider, setProvider] = useState<Provider | null>(null)
  const [providerFailed, setProviderFailed] = useState(false)
  const [pin, setPin] = useState('')
  const [recoveryWord, setRecoveryWord] = useState('')
  const [pinConfirm, setPinConfirm] = useState('')
  const [pinError, setPinError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [voiceNotice, setVoiceNotice] = useState(false)
  const [caseCode, setLocalCaseCode] = useState('')

  useEffect(() => {
    let alive = true
    fetchProviders()
      .then((providers) => {
        if (!alive) return
        const recipient = selectRecipient(providers)
        setProvider(recipient)
        setProviderFailed(recipient === null)
      })
      .catch(() => {
        if (alive) setProviderFailed(true)
      })
    return () => {
      alive = false
    }
  }, [])

  // Quick exit clears sessionStorage; while she is here the draft is local too.
  useEffect(() => {
    setDraft(JSON.stringify(flow.draft))
  }, [flow.draft])

  const fields = useMemo(() => fieldsForDraft(flow.draft), [flow.draft])
  const fieldKeys = Object.keys(fields)

  function goNext() {
    setFlow(nextStep)
  }
  function goBack() {
    setFlow(previousStep)
  }
  function edit(step: Step) {
    setFlow(beginEdit(flow, step))
  }

  async function handleSubmit() {
    setSubmitError(null)
    setPinError(null)

    if (!/^\d{4,6}$/.test(pin)) {
      setPinError(t('report.pin.invalid'))
      return
    }
    if (pin !== pinConfirm) {
      setPinError(t('report.pin.mismatch'))
      return
    }
    if (!provider) {
      setSubmitError(t('report.pin.recipientMissing'))
      return
    }
    if (flow.draft.needs.length === 0) {
      setSubmitError(t('report.needs.required'))
      return
    }
    if (fieldKeys.length === 0) {
      setSubmitError(t('report.pin.fieldsMissing'))
      return
    }
    if (!allNeedsConsented(flow.draft)) {
      setSubmitError(t('report.consent.required'))
      return
    }

    setSubmitting(true)
    try {
      const result = await submitReport(
        buildSubmitPayload(flow.draft, provider.id, pin, recoveryWord),
      )
      setLocalCaseCode(result.case_code)
      setDraft('')
      setCaseCode(result.case_code)
      onSubmitted(result.case_code)
      setFlow((current) => ({ ...current, step: 'submitted', editing: false }))
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 403 &&
        error.body?.stop_code === 'UNDER_18_STOP'
      ) {
        setFlow((current) => ({ ...current, step: 'under18', editing: false }))
      } else {
        setSubmitError(t('report.pin.submitError'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  const banner = <SimulatedBanner text={t('home.demoBanner')} context="reporting" />

  if (flow.step === 'under18') {
    return (
      <div>
        {banner}
        <div className="mt-4">
          <Under18Stop t={t} onBack={goBack} />
        </div>
        <button
          type="button"
          onClick={onCancel}
          data-testid="report-under18-back-help"
          className="mt-4 min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
        >
          {t('report.cancel')}
        </button>
      </div>
    )
  }

  if (flow.step === 'dangerStop') {
    return (
      <div>
        {banner}
        <div className="mt-4">
          <CrisisCard language={language} onBack={goBack} t={t} />
        </div>
        <button
          type="button"
          onClick={onCancel}
          data-testid="report-continue-later"
          className="mt-4 min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
        >
          {t('report.danger.continueLater')}
        </button>
      </div>
    )
  }

  if (flow.step === 'submitted') {
    return (
      <section data-testid="report-submitted" className="pb-8">
        {banner}
        <div className="mt-5 flex items-center gap-2 text-primary">
          <CheckIcon className="h-6 w-6" />
          <h1 className="font-headline text-display-lg-mobile text-on-surface">{t('report.submitted.title')}</h1>
        </div>
        <p className="mt-2 text-body-md leading-relaxed text-secondary-text">
          {t('report.submitted.body')}
        </p>
        <div
          data-testid="report-submitted-case"
          className="mt-5 rounded-lg border border-outline bg-sage-tint p-5"
        >
          <p className="font-label text-label-lg font-medium text-secondary-text">{t('report.submitted.caseCode')}</p>
          <p data-testid="report-case-code" className="mt-1 font-mono font-headline text-display-lg-mobile text-on-surface">
            {caseCode}
          </p>
          <p className="mt-3 text-body-md leading-relaxed text-secondary-text">
            {t('report.submitted.pinReminder')}
          </p>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onOpenStatus}
            data-testid="report-check-status"
            className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary"
          >
            {t('report.submitted.checkStatus')}
          </button>
          <button
            type="button"
            onClick={onHome}
            data-testid="report-home"
            className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
          >
            {t('report.submitted.home')}
          </button>
        </div>
      </section>
    )
  }

  if (flow.step === 'intro') {
    return (
      <section data-testid="report-step-intro" className="pb-8">
        {banner}
        <div className="mt-5 flex items-center gap-2 text-primary">
          <LockIcon className="h-6 w-6" />
          <h1 className="font-headline text-display-lg-mobile text-on-surface">{t('report.confidential.title')}</h1>
        </div>
        <p className="mt-2 text-body-md leading-relaxed text-secondary-text">
          {t('report.confidential.body')}
        </p>
        <ul className="mt-4 space-y-2 text-body-md leading-relaxed text-secondary-text">
          <li className="rounded-lg border border-outline bg-surface-card p-3">
            {t('report.confidential.point1')}
          </li>
          <li className="rounded-lg border border-outline bg-surface-card p-3">
            {t('report.confidential.point2')}
          </li>
          <li className="rounded-lg border border-outline bg-surface-card p-3">
            {t('report.confidential.point3')}
          </li>
        </ul>

        <div className="mt-5 rounded-lg border border-outline bg-sage-tint p-4">
          <div className="flex items-start gap-3">
            <ChatIcon className="mt-0.5 h-5 w-5 text-primary" />
            <div>
              <p className="font-medium">{t('report.voice.title')}</p>
              <p className="mt-1 text-body-md leading-relaxed text-secondary-text">
                {t('report.voice.body')}
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setVoiceNotice(true)}
              data-testid="report-voice-ask"
              className="flex items-center gap-2 min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
            >
              <SpeakerIcon className="h-4 w-4" />
              {t('report.voice.ask')}
            </button>
            <ListenButton
              text={t('report.voice.body')}
              language={language}
              label={t('report.voice.listen')}
              loadingLabel={t('common.loading')}
              stopLabel={t('assistant.stop')}
              fallbackLabel={t('common.audioUnavailable')}
              testId="report-voice-listen"
              fallbackTestId="report-voice-fallback"
              className="px-4 py-2"
            />
          </div>
          <p className="mt-2 text-label-md text-secondary-text">{t('report.voice.note')}</p>
          {voiceNotice && (
            <p role="status" className="mt-2 font-label text-label-md font-medium text-secondary-text">
              {t('common.audioPending')}
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={goNext}
            data-testid="report-start"
            className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary"
          >
            {t('report.start')}
          </button>
          <button
            type="button"
            onClick={onCancel}
            data-testid="report-cancel"
            className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
          >
            {t('report.cancel')}
          </button>
        </div>
      </section>
    )
  }

  if (flow.step === 'age') {
    return (
      <StepShell
        icon={STEP_ICON.age}
        title={t('report.age.title')}
        body={t('report.age.body')}
        testId="report-step-age"
        t={t}
        banner={banner}
        onBack={goBack}
        onSkip={goNext}
        footer={
          <button
            type="button"
            onClick={goNext}
            data-testid="report-continue"
            className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary"
          >
            {t('common.continue')}
          </button>
        }
      >
        <div className="grid grid-cols-2 gap-2">
          {ADULT_AGE_GROUPS.map((age) => (
            <ChoiceButton
              key={age}
              label={t(AGE_LABEL_KEY[age])}
              selected={flow.draft.ageGroup === age}
              testId={`report-age-${age}`}
              onClick={() => setFlow(withAge(flow, age))}
            />
          ))}
          <ChoiceButton
            label={t(AGE_LABEL_KEY.under_18)}
            selected={flow.draft.ageGroup === 'under_18'}
            testId="report-age-under_18"
            onClick={() => setFlow(withAge(flow, 'under_18'))}
          />
        </div>
      </StepShell>
    )
  }

  if (flow.step === 'danger') {
    return (
      <StepShell
        icon={STEP_ICON.danger}
        title={t('report.danger.title')}
        body={t('report.danger.body')}
        testId="report-step-danger"
        t={t}
        banner={banner}
        onBack={goBack}
        onSkip={goNext}
        footer={
          <button
            type="button"
            onClick={goNext}
            data-testid="report-continue"
            className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary"
          >
            {t('common.continue')}
          </button>
        }
      >
        <div className="grid grid-cols-2 gap-2">
          <ChoiceButton
            label={t('report.danger.yes')}
            selected={flow.draft.danger === 'yes'}
            testId="report-danger-yes"
            onClick={() => setFlow(withDanger(flow, 'yes'))}
          />
          <ChoiceButton
            label={t('report.danger.no')}
            selected={flow.draft.danger === 'no'}
            testId="report-danger-no"
            onClick={() => setFlow(withDanger(flow, 'no'))}
          />
        </div>
      </StepShell>
    )
  }

  if (flow.step === 'language') {
    return (
      <StepShell
        icon={STEP_ICON.language}
        title={t('report.language.title')}
        body={t('report.language.body')}
        testId="report-step-language"
        t={t}
        banner={banner}
        onBack={goBack}
        onSkip={goNext}
        footer={
          <button
            type="button"
            onClick={goNext}
            data-testid="report-continue"
            className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary"
          >
            {t('common.continue')}
          </button>
        }
      >
        <div className="grid grid-cols-2 gap-2">
          {LANGUAGES.map((item) => (
            <ChoiceButton
              key={item.code}
              label={item.label}
              selected={flow.draft.language === item.code}
              testId={`report-language-${item.code}`}
              onClick={() => setFlow(withLanguage(flow, item.code))}
            />
          ))}
        </div>
      </StepShell>
    )
  }

  if (flow.step === 'needs') {
    return (
      <StepShell
        icon={STEP_ICON.needs}
        title={t('report.needs.title')}
        body={t('report.needs.body')}
        testId="report-step-needs"
        t={t}
        banner={banner}
        onBack={goBack}
        onSkip={goNext}
        footer={
          <button
            type="button"
            onClick={goNext}
            data-testid="report-continue"
            className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary"
          >
            {t('common.continue')}
          </button>
        }
      >
        <p className="mb-2 text-label-md text-secondary-text">{t('report.needs.hint')}</p>
        <div className="space-y-2">
          {NEEDS.map((need) => (
            <ChoiceButton
              key={need}
              label={needLabel(t, need)}
              selected={flow.draft.needs.includes(need)}
              testId={`report-need-${need}`}
              onClick={() => setFlow(toggleNeed(flow, need))}
            />
          ))}
        </div>
      </StepShell>
    )
  }

  if (flow.step === 'contact') {
    return (
      <StepShell
        icon={STEP_ICON.contact}
        title={t('report.contact.title')}
        body={t('report.contact.body')}
        testId="report-step-contact"
        t={t}
        banner={banner}
        onBack={goBack}
        onSkip={goNext}
        footer={
          <button
            type="button"
            onClick={goNext}
            data-testid="report-continue"
            className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary"
          >
            {t('common.continue')}
          </button>
        }
      >
        <p className="mb-3 flex items-start gap-2 rounded-xl border border-outline bg-surface-peach p-3 text-label-md leading-relaxed text-on-surface">
          <WarningIcon className="mt-0.5 h-4 w-4 shrink-0" />
          {t('report.contact.warning')}
        </p>
        <label className="block font-label text-label-lg font-medium">
          {t('report.contact.way')}
          <input
            value={flow.draft.contactWay}
            onChange={(event) => setFlow(withContact(flow, { contactWay: event.target.value }))}
            data-testid="report-contact-way"
            placeholder={t('report.contact.wayPlaceholder')}
            className="mt-1 w-full rounded-lg border border-outline bg-surface-card px-3 py-2 text-base"
          />
        </label>
        <label className="mt-3 block font-label text-label-lg font-medium">
          {t('report.contact.time')}
          <input
            value={flow.draft.contactTime}
            onChange={(event) => setFlow(withContact(flow, { contactTime: event.target.value }))}
            data-testid="report-contact-time"
            placeholder={t('report.contact.timePlaceholder')}
            className="mt-1 w-full rounded-lg border border-outline bg-surface-card px-3 py-2 text-base"
          />
        </label>
      </StepShell>
    )
  }

  if (flow.step === 'description') {
    return (
      <StepShell
        icon={STEP_ICON.description}
        title={t('report.description.title')}
        body={t('report.description.body')}
        testId="report-step-description"
        t={t}
        banner={banner}
        onBack={goBack}
        onSkip={goNext}
        footer={
          <button
            type="button"
            onClick={goNext}
            data-testid="report-continue"
            className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary"
          >
            {t('common.continue')}
          </button>
        }
      >
        <p className="mb-3 flex items-start gap-2 rounded-xl border border-outline bg-surface-peach p-3 text-label-md leading-relaxed text-on-surface">
          <WarningIcon className="mt-0.5 h-4 w-4 shrink-0" />
          {t('report.description.warning')}
        </p>
        <textarea
          value={flow.draft.description}
          onChange={(event) => setFlow(withDescription(flow, event.target.value))}
          data-testid="report-description"
          rows={4}
          placeholder={t('report.description.placeholder')}
          className="w-full rounded-lg border border-outline bg-surface-card px-3 py-2 text-base"
        />
      </StepShell>
    )
  }

  if (flow.step === 'readback') {
    return (
      <StepShell
        icon={STEP_ICON.readback}
        title={t('report.readback.title')}
        body={t('report.readback.body')}
        testId="report-step-readback"
        t={t}
        banner={banner}
        onBack={goBack}
        footer={
          <button
            type="button"
            onClick={goNext}
            data-testid="report-readback-continue"
            className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary"
          >
            {t('common.continue')}
          </button>
        }
      >
        <div className="space-y-3">
          <ReadbackRow
            label={t('report.field.age_group')}
            value={flow.draft.ageGroup ? t(AGE_LABEL_KEY[flow.draft.ageGroup]) : t('report.readback.notAnswered')}
            onEdit={() => edit('age')}
            testId="readback-age"
            editLabel={t('common.edit')}
          />
          <ReadbackRow
            label={t('report.readback.language')}
            value={
              LANGUAGES.find((item) => item.code === flow.draft.language)?.label ??
              flow.draft.language
            }
            onEdit={() => edit('language')}
            testId="readback-language"
            editLabel={t('common.edit')}
          />
          <ReadbackRow
            label={t('report.readback.need')}
            value={
              flow.draft.needs.length > 0
                ? flow.draft.needs.map((need) => needLabel(t, need)).join(' · ')
                : t('report.needs.required')
            }
            onEdit={() => edit('needs')}
            testId="readback-needs"
            editLabel={t('common.edit')}
          />
          <ReadbackRow
            label={t('report.field.safe_contact')}
            value={
              [flow.draft.contactWay.trim(), flow.draft.contactTime.trim()]
                .filter(Boolean)
                .join(' · ') || t('report.readback.notAnswered')
            }
            onEdit={() => edit('contact')}
            testId="readback-contact"
            editLabel={t('common.edit')}
          />
          <ReadbackRow
            label={t('report.field.need_summary')}
            value={flow.draft.description.trim() || t('report.readback.notAnswered')}
            onEdit={() => edit('description')}
            testId="readback-description"
            editLabel={t('common.edit')}
          />
        </div>

        <div className="mt-4 rounded-lg border border-outline bg-surface-card p-4">
          <p className="font-label text-label-md font-semibold">{t('report.readback.fields')}</p>
          {fieldKeys.length > 0 ? (
            <ul className="mt-2 space-y-1 text-label-md text-secondary-text">
              {fieldKeys.map((key) => (
                <li key={key}>
                  {fieldLabel(t, key)}: {fields[key]}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-label-md text-secondary-text">{t('report.pin.fieldsMissing')}</p>
          )}
        </div>
      </StepShell>
    )
  }

  if (flow.step === 'consent') {
    const ready = allNeedsConsented(flow.draft)
    return (
      <StepShell
        icon={STEP_ICON.consent}
        title={t('report.consent.title')}
        body={t('report.consent.body')}
        testId="report-step-consent"
        t={t}
        banner={banner}
        onBack={goBack}
        footer={
          <button
            type="button"
            onClick={goNext}
            disabled={!ready}
            data-testid="report-consent-continue"
            className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary disabled:opacity-50"
          >
            {t('common.continue')}
          </button>
        }
      >
        <p className="mb-3 text-label-md text-secondary-text">{t('report.consent.multiNote')}</p>
        <div className="space-y-3">
          {flow.draft.needs.map((need) => {
            const consented = flow.draft.consents[need] === true
            return (
              <div
                key={need}
                data-testid={`report-consent-card-${need}`}
                className="rounded-lg border border-outline bg-surface-card p-4"
              >
                <p className="font-label text-label-md font-medium uppercase tracking-wide text-secondary-text">
                  {t('report.consent.destinationLabel')}
                </p>
                <p className="font-semibold">{recipientLabel(t, provider)}</p>
                <p className="mt-2 text-label-md text-secondary-text">
                  {t('report.readback.need')}: {needLabel(t, need)}
                </p>
                <p className="mt-2 font-label text-label-md font-medium text-secondary-text">
                  {t('report.consent.fieldsLabel')}
                </p>
                <ul className="mt-1 space-y-1 text-label-md text-secondary-text">
                  {fieldKeys.map((key) => (
                    <li key={key}>
                      {fieldLabel(t, key)}: {fields[key]}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => setFlow(toggleConsent(flow, need))}
                  aria-pressed={consented}
                  data-testid={`report-consent-${need}`}
                  className={
                    consented
                      ? 'mt-3 flex items-center gap-2 rounded-xl border border-primary bg-sage-tint px-3 py-2 font-label text-label-lg font-medium'
                      : 'mt-3 flex items-center gap-2 min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface'
                  }
                >
                  {consented ? <CheckIcon className="h-4 w-4" /> : <LockIcon className="h-4 w-4" />}
                  {consented ? t('report.consent.tapped') : t('report.consent.tap')}
                </button>
              </div>
            )
          })}
        </div>
        {!ready && (
          <p className="mt-3 text-label-md text-secondary-text">{t('report.consent.required')}</p>
        )}
      </StepShell>
    )
  }

  return (
    <StepShell
      icon={STEP_ICON.pin}
      title={t('report.pin.title')}
      body={t('report.pin.body')}
      testId="report-step-pin"
      t={t}
      banner={banner}
      onBack={goBack}
      footer={
        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting}
          data-testid="report-submit"
          className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary disabled:opacity-50"
        >
          {submitting ? t('report.pin.submitting') : t('report.pin.submit')}
        </button>
      }
    >
      <div className="space-y-3">
        <label className="block font-label text-label-lg font-medium">
          {t('report.pin.placeholder')}
          <input
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            data-testid="report-pin"
            inputMode="numeric"
            autoComplete="off"
            className="mt-1 w-full rounded-lg border border-outline bg-surface-card px-3 py-2 text-base"
          />
        </label>
        <label className="block font-label text-label-lg font-medium">
          {t('report.pin.confirmPlaceholder')}
          <input
            value={pinConfirm}
            onChange={(event) => setPinConfirm(event.target.value)}
            data-testid="report-pin-confirm"
            inputMode="numeric"
            autoComplete="off"
            className="mt-1 w-full rounded-lg border border-outline bg-surface-card px-3 py-2 text-base"
          />
        </label>

        {/* Optional personal recovery word: only a hash is stored. */}
        <div className="rounded-lg border border-outline bg-surface p-3">
          <p className="font-label text-label-lg font-medium text-on-surface">
            {t('report.recovery.title')}
          </p>
          <p className="mt-1 text-label-md leading-relaxed text-secondary-text">
            {t('report.recovery.body')}
          </p>
          <input
            value={recoveryWord}
            onChange={(event) => setRecoveryWord(event.target.value)}
            data-testid="report-recovery-word"
            placeholder={t('report.recovery.label')}
            className="mt-2 w-full rounded-lg border border-outline bg-surface-card px-3 py-2 text-base"
          />
          <p className="mt-1 text-label-md text-secondary-text">{t('report.recovery.hint')}</p>
        </div>
      </div>

      {pinError && (
        <p role="alert" data-testid="report-pin-error" className="mt-2 font-label text-label-md text-on-surface">
          {pinError}
        </p>
      )}
      {submitError && (
        <p role="alert" data-testid="report-submit-error" className="mt-2 font-label text-label-md text-on-surface">
          {submitError}
        </p>
      )}
      {providerFailed && (
        <p role="alert" className="mt-2 font-label text-label-md text-on-surface">
          {t('report.pin.recipientMissing')}
        </p>
      )}
      <p className="mt-3 flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-label-md text-secondary-text">
        <ChevronIcon className="h-4 w-4" />
        {t('report.consent.multiNote')}
      </p>
    </StepShell>
  )
}

function ReadbackRow({
  label,
  value,
  onEdit,
  testId,
  editLabel,
}: {
  label: string
  value: string
  onEdit: () => void
  testId: string
  editLabel: string
}) {
  return (
    <div
      data-testid={`report-${testId}`}
      className="flex items-start justify-between gap-3 rounded-lg border border-outline bg-surface-card p-3"
    >
      <div>
        <p className="font-label text-label-md font-medium text-secondary-text">{label}</p>
        <p className="mt-0.5 font-label text-label-md text-on-surface">{value}</p>
      </div>
      <button
        type="button"
        onClick={onEdit}
        data-testid={`report-edit-${testId.replace('readback-', '')}`}
        className="shrink-0 font-label text-label-md font-medium text-primary underline"
      >
        {editLabel}
      </button>
    </div>
  )
}
