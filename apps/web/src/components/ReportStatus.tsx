import { useState } from 'react'
import { SimulatedBanner } from './SimulatedBanner'
import { HelpIcon } from './Icons'
import { fieldLabel, needLabel, recipientLabel, statusLabel } from './ReportFlow'
import {
  ApiError,
  fetchStatus,
  recoverRequest,
  withdrawReport,
  type StatusResult,
  type WithdrawRecipient,
} from '../lib/reportApi'

interface ReportStatusProps {
  t: (key: string) => string
  initialCaseCode: string
  onBack: () => void
}

type FormError = 'invalid' | 'locked' | 'error' | null

export function ReportStatus({ t, initialCaseCode, onBack }: ReportStatusProps) {
  const [caseCode, setCaseCode] = useState(initialCaseCode)
  const [pin, setPin] = useState('')
  const [recoverOpen, setRecoverOpen] = useState(false)
  const [recoveryWord, setRecoveryWord] = useState('')
  const [recovering, setRecovering] = useState(false)
  const [recoverNote, setRecoverNote] = useState<string | null>(null)
  const [result, setResult] = useState<StatusResult | null>(null)
  const [formError, setFormError] = useState<FormError>(null)
  const [loading, setLoading] = useState(false)
  const [withdrawing, setWithdrawing] = useState(false)
  const [withdrawNotice, setWithdrawNotice] = useState<'success' | null>(null)
  const [refusal, setRefusal] = useState<WithdrawRecipient[] | null>(null)

  function errorFor(error: unknown): FormError {
    if (error instanceof ApiError) {
      if (error.status === 401) return 'invalid'
      if (error.status === 429) return 'locked'
    }
    return 'error'
  }

  async function check() {
    setFormError(null)
    setWithdrawNotice(null)
    setRefusal(null)
    setLoading(true)
    try {
      const next = await fetchStatus(caseCode, pin)
      setResult(next)
    } catch (error) {
      setResult(null)
      setFormError(errorFor(error))
    } finally {
      setLoading(false)
    }
  }

  async function withdraw() {
    setFormError(null)
    setWithdrawNotice(null)
    setRefusal(null)
    setWithdrawing(true)
    try {
      await withdrawReport(caseCode, pin)
      setWithdrawNotice('success')
      const next = await fetchStatus(caseCode, pin)
      setResult(next)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        const recipients = error.body?.recipients
        setRefusal(Array.isArray(recipients) ? (recipients as WithdrawRecipient[]) : [])
      } else {
        setFormError(errorFor(error))
      }
    } finally {
      setWithdrawing(false)
    }
  }

  return (
    <section data-testid="report-status" className="pb-8">
      <button type="button" onClick={onBack} className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface">
        {t('common.back')}
      </button>

      <SimulatedBanner text={t('home.demoBanner')} context="reporting" />

      <div className="mt-5 flex items-center gap-2 text-primary">
        <HelpIcon className="h-6 w-6" />
        <h1 className="font-headline text-display-lg-mobile text-on-surface">{t('report.status.title')}</h1>
      </div>
      <p className="mt-2 text-body-md leading-relaxed text-secondary-text">{t('report.status.body')}</p>

      <div className="mt-4 space-y-3">
        <label className="block font-label text-label-lg font-medium">
          {t('report.status.caseCode')}
          <input
            value={caseCode}
            onChange={(event) => setCaseCode(event.target.value)}
            data-testid="status-case-code"
            autoComplete="off"
            className="mt-1 w-full rounded-lg border border-outline bg-surface-card px-3 py-2 font-mono text-base"
          />
        </label>
        <label className="block font-label text-label-lg font-medium">
          {t('report.status.pin')}
          <input
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            data-testid="status-pin"
            inputMode="numeric"
            autoComplete="off"
            className="mt-1 w-full rounded-lg border border-outline bg-surface-card px-3 py-2 text-base"
          />
        </label>
      </div>

      <button
        type="button"
        onClick={() => setRecoverOpen((open) => !open)}
        data-testid="status-recover-toggle"
        className="min-h-[48px] font-label text-label-md text-secondary-text underline"
      >
        {t('status.recover')}
      </button>

      {recoverOpen && (
        <div className="rounded-lg border border-outline bg-surface-card p-3" data-testid="status-recover-panel">
          <p className="text-label-md leading-relaxed text-secondary-text">{t('status.recoverHint')}</p>
          <input
            value={recoveryWord}
            onChange={(event) => setRecoveryWord(event.target.value)}
            data-testid="status-recover-word"
            placeholder={t('report.recovery.label')}
            className="mt-2 w-full rounded-lg border border-outline bg-surface-card px-3 py-2 text-base"
          />
          <button
            type="button"
            onClick={async () => {
              setRecovering(true)
              setRecoverNote(null)
              try {
                const recovered = await recoverRequest(recoveryWord)
                if (recovered.found && recovered.case_code) {
                  setCaseCode(recovered.case_code)
                  // The word stands in for the PIN for reading the status.
                  if (recovered.status) setResult(recovered.status)
                  setRecoverNote(t('status.recoverFound'))
                } else {
                  setRecoverNote(t('status.recoverNotFound'))
                }
              } catch {
                setRecoverNote(t('status.recoverNotFound'))
              } finally {
                setRecovering(false)
              }
            }}
            disabled={recovering || recoveryWord.trim().length < 3}
            data-testid="status-recover-apply"
            className="mt-2 min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface disabled:opacity-50"
          >
            {recovering ? t('common.loading') : t('status.recoverApply')}
          </button>
          {recoverNote && (
            <p role="status" data-testid="status-recover-note" className="mt-2 font-label text-label-md text-on-surface">
              {recoverNote}
            </p>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={check}
          disabled={loading}
          data-testid="status-check"
          className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary disabled:opacity-50"
        >
          {loading ? t('report.status.checking') : t('report.status.check')}
        </button>
        {result && (
          <button
            type="button"
            onClick={check}
            disabled={loading}
            data-testid="status-refresh"
            className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
          >
            {t('report.status.refresh')}
          </button>
        )}
      </div>

      {formError && (
        <p role="alert" data-testid="status-error" className="mt-3 rounded-md border border-outline bg-rose-tint px-3 py-2 font-label text-label-md text-on-surface">
          {formError === 'invalid'
            ? t('report.status.invalid')
            : formError === 'locked'
              ? t('report.status.locked')
              : t('report.status.error')}
        </p>
      )}

      {withdrawNotice === 'success' && (
        <p role="status" data-testid="status-withdraw-success" className="mt-3 rounded-md border border-outline bg-sage-tint px-3 py-2 font-label text-label-md text-on-surface">
          {t('report.status.withdrawSuccess')}
        </p>
      )}

      {refusal && (
        <div
          data-testid="status-withdraw-refused"
          className="mt-3 rounded-lg border border-outline bg-rose-tint p-4"
        >
          <p className="font-semibold text-on-surface">{t('report.status.refusedTitle')}</p>
          <p className="mt-1 text-body-md leading-relaxed text-secondary-text">
            {t('report.status.refusedBody')}
          </p>
          {refusal.length > 0 && (
            <ul className="mt-3 space-y-2 text-label-md text-secondary-text">
              {refusal.map((recipient) => (
                <li key={recipient.referral_id}>
                  <p className="font-medium">{recipient.provider.name}</p>
                  {recipient.provider.phone && (
                    <a href={`tel:${recipient.provider.phone}`} className="underline">
                      {recipient.provider.phone}
                    </a>
                  )}
                  {recipient.provider.website && (
                    <a
                      href={recipient.provider.website}
                      className="ml-2 underline"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t('report.status.contact')}
                    </a>
                  )}
                  {recipient.provider.public_location && (
                    <p className="text-label-md text-secondary-text">{recipient.provider.public_location}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {result && (
        <div className="mt-5" data-testid="status-result">
          <div className="rounded-lg border border-outline bg-surface-card p-4">
            <p className="font-label text-label-md font-medium text-secondary-text">{t('report.status.caseCode')}</p>
            <p className="font-mono font-headline text-headline-md text-on-surface">{result.case_code}</p>
            <p className="mt-2 text-body-md leading-relaxed text-secondary-text">
              {result.withdrawable
                ? t('report.status.withdrawable')
                : t('report.status.notWithdrawable')}
            </p>
            <button
              type="button"
              onClick={withdraw}
              disabled={withdrawing}
              data-testid="status-withdraw"
              className="mt-3 rounded-lg border border-outline bg-surface-card px-4 py-2 font-label text-label-lg font-medium text-on-surface disabled:opacity-50"
            >
              {withdrawing ? t('report.status.withdrawing') : t('report.status.withdraw')}
            </button>
          </div>

          <h2 className="mt-5 font-headline text-headline-md text-on-surface">{t('report.status.referrals')}</h2>
          <ul className="mt-2 space-y-3">
            {result.referrals.map((referral) => (
              <li
                key={referral.id}
                data-testid="status-referral"
                className="rounded-lg border border-outline bg-surface-card p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{needLabel(t, referral.need)}</p>
                    <p className="text-label-md text-secondary-text">
                      {recipientLabel(t, referral.destination)}
                    </p>
                  </div>
                  <span className="rounded-full bg-sage-tint px-3 py-1 font-label text-label-md font-medium text-primary">
                    {statusLabel(t, referral.status)}
                  </span>
                </div>
                <p className="mt-2 text-label-md text-secondary-text">
                  {t('report.status.created')}: {referral.created_on}
                </p>
                {referral.fields_shared.length > 0 && (
                  <div className="mt-2">
                    <p className="font-label text-label-md font-medium text-secondary-text">
                      {t('report.status.fields')}
                    </p>
                    <ul className="mt-1 text-label-md text-secondary-text">
                      {referral.fields_shared.map((field) => (
                        <li key={field}>{fieldLabel(t, field)}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {referral.events.length > 0 && (
                  <div className="mt-2">
                    <p className="font-label text-label-md font-medium text-secondary-text">
                      {t('report.status.events')}
                    </p>
                    <ul className="mt-1 space-y-1 text-label-md text-secondary-text">
                      {referral.events.map((event, index) => (
                        <li key={`${event.status}-${index}`}>
                          {statusLabel(t, event.status)} · {event.created_on}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
