import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { SimulatedBanner } from './components/SimulatedBanner'
import { Logo } from './components/Logo'
import { CheckIcon } from './components/Icons'
import { fieldLabel, needLabel, statusLabel } from './components/ReportFlow'
import { translate } from './i18n'
import { ApiError, apiRequest } from './lib/reportApi'

interface AdminReferral {
  id: string
  seq: number
  report_id: string
  channel: string
  need: string
  status: string
  fields_shared: string[]
  created_on: string
  acknowledged_on: string | null
  simulated: boolean
  provider: {
    id: string
    name: string | null
    phone: string | null
    website: string | null
    public_location: string | null
  }
}

interface AdminReferralDetail {
  referral: AdminReferral
  fields: Record<string, string>
  fields_shared: string[]
  payload_available: boolean
}

interface AdminFlag {
  id: string
  target_type: 'post' | 'comment' | 'user'
  target_id: string
  target_text: string
  target_author_id: string | null
  target_author_pseudonym: string | null
  target_author_status: string | null
  reason: string
  created_on: string
}

interface AdminSubmission {
  id: string
  category: string
  title: string
  organization: string
  description: string
  apply_url: string
  deadline: string | null
  location: string
  extra_info: string
  language: string
  status: string
  created_on: string
}

interface AdminFlaggedListing {
  id: string
  title: string
  organization: string
  status: string
  deadline: string | null
  open_flags: number
}

const CHECKLIST = [
  'admin.checkSource',
  'admin.checkEmployer',
  'admin.checkNoFee',
  'admin.checkDeadline',
  'admin.checkDuplicate',
  'admin.checkNoPersonal',
  'admin.checkLicensed',
] as const

/** Approval stays disabled until these five key checks are ticked. */
const REQUIRED_CHECKS = [
  'admin.checkSource',
  'admin.checkEmployer',
  'admin.checkNoFee',
  'admin.checkDeadline',
  'admin.checkNoPersonal',
] as const

const REJECT_REASONS = [
  { value: 'scam', key: 'admin.reasonScam' },
  { value: 'expired', key: 'admin.reasonExpired' },
  { value: 'no_official_source', key: 'admin.reasonNoSource' },
  { value: 'duplicate', key: 'admin.reasonDuplicate' },
  { value: 'fee_required', key: 'admin.reasonFee' },
  { value: 'other', key: 'admin.reasonOther' },
] as const

const ADMIN_STATUSES = [
  { value: 'received', key: 'admin.statusReceived', testId: 'admin-status-received' },
  { value: 'in_progress', key: 'admin.statusInProgress', testId: 'admin-status-in_progress' },
  { value: 'referred', key: 'admin.statusReferred', testId: 'admin-status-referred' },
  { value: 'closed', key: 'admin.statusClosed', testId: 'admin-status-closed' },
] as const

function channelLabel(t: (key: string) => string, channel: string): string {
  if (channel === 'ussd') return t('admin.channelUssd')
  if (channel === 'telegram') return t('admin.channelTelegram')
  return channel
}

export function AdminApp() {
  const t = useCallback((key: string) => translate('en', key).text, [])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [checking, setChecking] = useState(true)
  const [loggedIn, setLoggedIn] = useState(false)
  const [loginError, setLoginError] = useState(false)
  const [signingIn, setSigningIn] = useState(false)
  const [referrals, setReferrals] = useState<AdminReferral[]>([])
  const [listError, setListError] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detail, setDetail] = useState<AdminReferralDetail | null>(null)
  const [detailError, setDetailError] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [updated, setUpdated] = useState(false)
  const [view, setView] = useState<'inbox' | 'flags' | 'opportunities'>('inbox')
  const [flags, setFlags] = useState<AdminFlag[]>([])
  const [flagsError, setFlagsError] = useState(false)
  const [flagBusy, setFlagBusy] = useState<string | null>(null)
  const [flagUpdated, setFlagUpdated] = useState(false)
  const [submissions, setSubmissions] = useState<AdminSubmission[]>([])
  const [flaggedListings, setFlaggedListings] = useState<AdminFlaggedListing[]>([])
  const [opportunitiesError, setOpportunitiesError] = useState(false)
  const [opportunityBusy, setOpportunityBusy] = useState<string | null>(null)
  const [opportunityUpdated, setOpportunityUpdated] = useState(false)
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({})
  const [verifiedChoices, setVerifiedChoices] = useState<Record<string, boolean>>({})
  const [checklist, setChecklist] = useState<Record<string, Record<string, boolean>>>({})

  const loadReferrals = useCallback(async () => {
    setListError(false)
    try {
      const body = await apiRequest<{ referrals: AdminReferral[] }>('/admin/referrals')
      setReferrals(Array.isArray(body.referrals) ? body.referrals : [])
      setLoggedIn(true)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setLoggedIn(false)
      } else {
        setListError(true)
      }
    }
  }, [])

  useEffect(() => {
    loadReferrals().finally(() => setChecking(false))
  }, [loadReferrals])

  const loadFlags = useCallback(async () => {
    setFlagsError(false)
    try {
      const body = await apiRequest<{ flags: AdminFlag[] }>('/admin/flags')
      setFlags(Array.isArray(body.flags) ? body.flags : [])
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setLoggedIn(false)
      } else {
        setFlagsError(true)
      }
    }
  }, [])

  useEffect(() => {
    if (loggedIn) {
      void loadFlags()
    }
  }, [loggedIn, loadFlags])

  const loadOpportunities = useCallback(async () => {
    setOpportunitiesError(false)
    try {
      const [submissionBody, flaggedBody] = await Promise.all([
        apiRequest<{ submissions: AdminSubmission[] }>('/admin/opportunity-submissions'),
        apiRequest<{ listings: AdminFlaggedListing[] }>('/admin/opportunities/flagged'),
      ])
      setSubmissions(Array.isArray(submissionBody.submissions) ? submissionBody.submissions : [])
      setFlaggedListings(Array.isArray(flaggedBody.listings) ? flaggedBody.listings : [])
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setLoggedIn(false)
      } else {
        setOpportunitiesError(true)
      }
    }
  }, [])

  useEffect(() => {
    if (loggedIn) {
      void loadOpportunities()
    }
  }, [loggedIn, loadOpportunities])

  async function flagAction(id: string, action: 'dismiss' | 'warn' | 'restrict' | 'remove') {
    setFlagBusy(id)
    setFlagUpdated(false)
    setFlagsError(false)
    try {
      await apiRequest(`/admin/flags/${id}/${action}`, { method: 'POST' })
      await loadFlags()
      setFlagUpdated(true)
    } catch {
      setFlagsError(true)
    } finally {
      setFlagBusy(null)
    }
  }

  async function approveSubmission(id: string) {
    setOpportunityBusy(id)
    setOpportunityUpdated(false)
    setOpportunitiesError(false)
    try {
      await apiRequest(`/admin/opportunity-submissions/${id}/approve`, {
        method: 'POST',
        body: JSON.stringify({ verified: verifiedChoices[id] === true }),
      })
      await loadOpportunities()
      setOpportunityUpdated(true)
    } catch {
      setOpportunitiesError(true)
    } finally {
      setOpportunityBusy(null)
    }
  }

  async function rejectSubmission(id: string) {
    const reason = rejectReasons[id]
    if (!reason) return
    setOpportunityBusy(id)
    setOpportunityUpdated(false)
    setOpportunitiesError(false)
    try {
      await apiRequest(`/admin/opportunity-submissions/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      })
      await loadOpportunities()
      setOpportunityUpdated(true)
    } catch {
      setOpportunitiesError(true)
    } finally {
      setOpportunityBusy(null)
    }
  }

  async function listingAction(id: string, action: 'restore' | 'hide') {
    setOpportunityBusy(id)
    setOpportunityUpdated(false)
    setOpportunitiesError(false)
    try {
      await apiRequest(`/admin/opportunities/${id}/${action}`, { method: 'POST' })
      await loadOpportunities()
      setOpportunityUpdated(true)
    } catch {
      setOpportunitiesError(true)
    } finally {
      setOpportunityBusy(null)
    }
  }

  function toggleChecklist(id: string, key: string) {
    setChecklist((current) => ({
      ...current,
      [id]: { ...(current[id] ?? {}), [key]: !(current[id]?.[key] ?? false) },
    }))
  }

  function checklistComplete(id: string): boolean {
    const state = checklist[id] ?? {}
    return REQUIRED_CHECKS.every((key) => state[key] === true)
  }

  async function login(event: FormEvent) {
    event.preventDefault()
    setLoginError(false)
    setSigningIn(true)
    try {
      await apiRequest('/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      setPassword('')
      setLoggedIn(true)
      await loadReferrals()
    } catch {
      setLoginError(true)
    } finally {
      setSigningIn(false)
    }
  }

  async function logout() {
    try {
      await apiRequest('/admin/logout', { method: 'POST' })
    } catch {
      // The local state is still cleared below.
    }
    setLoggedIn(false)
    setReferrals([])
    setSelectedId(null)
    setDetail(null)
    setFlags([])
    setSubmissions([])
    setFlaggedListings([])
    setChecklist({})
    setVerifiedChoices({})
    setRejectReasons({})
    setView('inbox')
  }

  async function openReferral(id: string) {
    setSelectedId(id)
    setDetail(null)
    setDetailError(false)
    setUpdated(false)
    try {
      const body = await apiRequest<AdminReferralDetail>(`/admin/referrals/${id}`)
      setDetail(body)
    } catch {
      setDetailError(true)
    }
  }

  async function setStatus(status: string) {
    if (!selectedId) return
    setUpdating(true)
    setUpdated(false)
    try {
      const body = await apiRequest<{ referral: AdminReferral }>(
        `/admin/referrals/${selectedId}/status`,
        {
          method: 'POST',
          body: JSON.stringify({ status }),
        },
      )
      setDetail((current) =>
        current
          ? {
              ...current,
              referral: body.referral,
              fields_shared: body.referral.fields_shared,
            }
          : current,
      )
      setUpdated(true)
      await loadReferrals()
    } catch {
      setDetailError(true)
    } finally {
      setUpdating(false)
    }
  }

  const banner = <SimulatedBanner text={t('admin.demoBanner')} context="admin" />

  if (checking) {
    return (
      <div className="min-h-dvh bg-surface px-4 py-6">
        <div className="mx-auto max-w-5xl">
          {banner}
          <div className="mt-4 flex items-center gap-2">
            <Logo loading="eager" />
            <p className="font-label text-label-md text-secondary-text">{t('admin.loading')}</p>
          </div>
        </div>
      </div>
    )
  }

  if (!loggedIn) {
    return (
      <div className="min-h-dvh bg-surface px-4 py-6 text-on-surface">
        <div className="mx-auto max-w-5xl">
          {banner}
          <div className="mt-5 flex items-center gap-2">
            <Logo loading="eager" />
            <h1 className="text-2xl font-title">{t('admin.loginTitle')}</h1>
          </div>
          <p className="mt-2 text-body-md text-on-surface">{t('admin.loginBody')}</p>
          <form onSubmit={login} data-testid="admin-login-form" className="mt-5 space-y-3">
            <label className="block font-label text-label-lg font-medium">
              {t('admin.email')}
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                data-testid="admin-email"
                autoComplete="username"
                className="mt-1 w-full min-h-[48px] rounded-lg border border-outline bg-surface-card px-3 py-2 text-body-md text-on-surface"
              />
            </label>
            <label className="block font-label text-label-lg font-medium">
              {t('admin.password')}
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                data-testid="admin-password"
                autoComplete="current-password"
                className="mt-1 w-full min-h-[48px] rounded-lg border border-outline bg-surface-card px-3 py-2 text-body-md text-on-surface"
              />
            </label>
            <button
              type="submit"
              disabled={signingIn}
              data-testid="admin-login"
              className="rounded-xl bg-primary px-4 py-2 font-label text-label-lg font-medium text-on-surface disabled:opacity-50"
            >
              {signingIn ? t('admin.loggingIn') : t('admin.login')}
            </button>
          </form>
          {loginError && (
            <p role="alert" data-testid="admin-login-error" className="mt-3 text-body-md text-on-surface">
              {t('admin.loginError')}
            </p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-surface px-4 py-6 text-on-surface">
      <div className="mx-auto max-w-5xl">
        {banner}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Logo />
            <h1 className="font-headline text-headline-lg">{t('admin.title')}</h1>
          </div>
          <button
            type="button"
            onClick={logout}
            data-testid="admin-logout"
            className="min-h-[48px] rounded-md border border-outline bg-surface-card px-4 py-1.5 font-label text-label-md text-on-surface"
          >
            {t('admin.logout')}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setView('inbox')
              setFlagUpdated(false)
            }}
            data-testid="admin-view-inbox"
            className={
              view === 'inbox'
                ? 'rounded-xl bg-primary px-3 py-2 font-label text-label-lg font-medium text-on-surface'
                : 'min-h-[48px] rounded-md border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface'
            }
          >
            {t('admin.inboxTab')}
            {referrals.length > 0 ? ` (${referrals.length})` : ''}
          </button>
          <button
            type="button"
            onClick={() => {
              setView('flags')
              setSelectedId(null)
              setDetail(null)
              setFlagUpdated(false)
            }}
            data-testid="admin-view-flags"
            className={
              view === 'flags'
                ? 'rounded-xl bg-primary px-3 py-2 font-label text-label-lg font-medium text-on-surface'
                : 'min-h-[48px] rounded-md border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface'
            }
          >
            {t('admin.flags')}
            {flags.length > 0 ? ` (${flags.length})` : ''}
          </button>
          <button
            type="button"
            onClick={() => {
              setView('opportunities')
              setSelectedId(null)
              setDetail(null)
              setOpportunityUpdated(false)
            }}
            data-testid="admin-view-opportunities"
            className={
              view === 'opportunities'
                ? 'rounded-xl bg-primary px-3 py-2 font-label text-label-lg font-medium text-on-surface'
                : 'min-h-[48px] rounded-md border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface'
            }
          >
            {t('admin.opportunitiesTab')}
            {submissions.length > 0 ? ` (${submissions.length})` : ''}
          </button>
        </div>

        {view === 'flags' ? (
          <section data-testid="admin-flags" className="mt-5">
            <h2 className="font-headline text-headline-md">{t('admin.flags')}</h2>
            <p className="mt-2 rounded-lg border border-outline bg-sage-tint px-4 py-3 text-body-md leading-relaxed text-on-surface">
              {t('admin.flagNote')}
            </p>
            {flagsError && (
              <p role="alert" className="mt-3 text-body-md text-on-surface">
                {t('admin.flagError')}
              </p>
            )}
            {flagUpdated && (
              <p role="status" className="mt-3 flex items-center gap-1 font-label text-label-md text-primary">
                <CheckIcon className="h-4 w-4" />
                {t('admin.flagUpdated')}
              </p>
            )}
            {flags.length === 0 ? (
              <p data-testid="admin-flagsEmpty" className="mt-3 font-label text-label-md text-secondary-text">
                {t('admin.flagsEmpty')}
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {flags.map((flag) => (
                  <li
                    key={flag.id}
                    data-testid="admin-flag-row"
                    data-target-type={flag.target_type}
                    data-reason={flag.reason}
                    className="rounded-lg border border-outline bg-surface-card p-4"
                  >
                    <dl className="grid grid-cols-2 gap-2 font-label text-label-md">
                      <dt className="text-secondary-text">{t('admin.flagTarget')}</dt>
                      <dd className="break-words">
                        {flag.target_type === 'post'
                          ? t('admin.targetPost')
                          : flag.target_type === 'comment'
                            ? t('admin.targetComment')
                            : t('admin.targetUser')}
                        : {flag.target_text}
                      </dd>
                      <dt className="text-secondary-text">{t('admin.flagAuthor')}</dt>
                      <dd data-testid="admin-flag-author">
                        {flag.target_author_pseudonym ?? t('admin.notFound')}
                        {flag.target_author_status === 'restricted'
                          ? ` · ${t('admin.restricted')}`
                          : ''}
                      </dd>
                      <dt className="text-secondary-text">{t('admin.flagReason')}</dt>
                      <dd data-testid="admin-flag-reason">
                        {t(`community.reason.${flag.reason}`)}
                      </dd>
                      <dt className="text-secondary-text">{t('admin.flagDay')}</dt>
                      <dd>{flag.created_on}</dd>
                    </dl>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void flagAction(flag.id, 'dismiss')}
                        disabled={flagBusy === flag.id}
                        data-testid="admin-flag-dismiss"
                        className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface disabled:opacity-50"
                      >
                        {t('admin.dismiss')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void flagAction(flag.id, 'warn')}
                        disabled={flagBusy === flag.id}
                        data-testid="admin-flag-warn"
                        className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface disabled:opacity-50"
                      >
                        {t('admin.warn')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void flagAction(flag.id, 'restrict')}
                        disabled={flagBusy === flag.id}
                        data-testid="admin-flag-restrict"
                        className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface disabled:opacity-50"
                      >
                        {t('admin.restrict')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void flagAction(flag.id, 'remove')}
                        disabled={flagBusy === flag.id || flag.target_type === 'user'}
                        data-testid="admin-flag-remove"
                        className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface disabled:opacity-50"
                      >
                        {t('admin.remove')}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : view === 'opportunities' ? (
          <section data-testid="admin-opportunities" className="mt-5">
            <h2 className="font-headline text-headline-md">{t('admin.opportunityReview')}</h2>
            {opportunitiesError && (
              <p role="alert" className="mt-3 text-body-md text-on-surface">
                {t('admin.opportunityError')}
              </p>
            )}
            {opportunityUpdated && (
              <p role="status" className="mt-3 flex items-center gap-1 font-label text-label-md text-primary">
                <CheckIcon className="h-4 w-4" />
                {t('admin.opportunityUpdated')}
              </p>
            )}

            <h3 className="mt-4 font-title">{t('admin.pendingSubmissions')}</h3>
            {submissions.length === 0 ? (
              <p data-testid="admin-submissions-empty" className="mt-2 font-label text-label-md text-secondary-text">
                {t('admin.noSubmissions')}
              </p>
            ) : (
              <ul className="mt-2 space-y-3">
                {submissions.map((submission) => (
                  <li
                    key={submission.id}
                    data-testid="admin-submission-row"
                    data-submission-id={submission.id}
                    className="rounded-lg border border-outline bg-surface-card p-4"
                  >
                    <dl className="grid grid-cols-2 gap-2 font-label text-label-md">
                      <dt className="text-secondary-text">{t('admin.submissionTitle')}</dt>
                      <dd className="break-words">{submission.title}</dd>
                      <dt className="text-secondary-text">{t('admin.submissionOrganization')}</dt>
                      <dd className="break-words">{submission.organization}</dd>
                      <dt className="text-secondary-text">{t('admin.submissionCategory')}</dt>
                      <dd>{submission.category}</dd>
                      <dt className="text-secondary-text">{t('admin.submissionDescription')}</dt>
                      <dd className="break-words">{submission.description}</dd>
                      <dt className="text-secondary-text">{t('admin.submissionSource')}</dt>
                      <dd className="break-all">
                        {submission.apply_url ? (
                          /^https?:\/\//i.test(submission.apply_url) ? (
                            <a
                              href={submission.apply_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary underline"
                            >
                              {submission.apply_url}
                            </a>
                          ) : (
                            submission.apply_url
                          )
                        ) : (
                          '—'
                        )}
                      </dd>
                      <dt className="text-secondary-text">{t('admin.submissionDeadline')}</dt>
                      <dd>{submission.deadline ?? '—'}</dd>
                      <dt className="text-secondary-text">{t('admin.submissionLocation')}</dt>
                      <dd className="break-words">{submission.location || '—'}</dd>
                      <dt className="text-secondary-text">{t('admin.submissionExtra')}</dt>
                      <dd className="break-words">{submission.extra_info || '—'}</dd>
                    </dl>

                    <fieldset
                      className="mt-3 rounded-xl bg-surface p-3"
                      data-testid="admin-checklist"
                    >
                      <legend className="px-1 font-label text-label-lg font-medium">
                        {t('admin.checklist')}
                      </legend>
                      <div className="mt-1 grid gap-1 sm:grid-cols-2">
                        {CHECKLIST.map((key) => (
                          <label key={key} className="flex items-start gap-2 font-label text-label-md">
                            <input
                              type="checkbox"
                              checked={checklist[submission.id]?.[key] === true}
                              onChange={() => toggleChecklist(submission.id, key)}
                              data-testid={`admin-check-${submission.id}-${key}`}
                              className="mt-0.5"
                            />
                            <span>{t(key)}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    <label className="mt-3 flex items-center gap-2 font-label text-label-lg font-medium">
                      <input
                        type="checkbox"
                        checked={verifiedChoices[submission.id] === true}
                        onChange={(event) =>
                          setVerifiedChoices((current) => ({
                            ...current,
                            [submission.id]: event.target.checked,
                          }))
                        }
                        data-testid={`admin-verified-${submission.id}`}
                      />
                      <span>{t('admin.verifiedToggle')}</span>
                    </label>

                    {!checklistComplete(submission.id) && (
                      <p
                        data-testid={`admin-checklist-required-${submission.id}`}
                        className="mt-3 font-label text-label-md text-secondary-text"
                      >
                        {t('admin.checklistRequired')}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void approveSubmission(submission.id)}
                        disabled={
                          opportunityBusy === submission.id || !checklistComplete(submission.id)
                        }
                        data-testid={`admin-approve-${submission.id}`}
                        className="rounded-xl bg-primary px-3 py-2 font-label text-label-lg font-medium text-on-surface disabled:opacity-50"
                      >
                        {t('admin.approve')}
                      </button>
                      <select
                        value={rejectReasons[submission.id] ?? ''}
                        onChange={(event) =>
                          setRejectReasons((current) => ({
                            ...current,
                            [submission.id]: event.target.value,
                          }))
                        }
                        data-testid={`admin-reject-reason-${submission.id}`}
                        aria-label={t('admin.rejectReason')}
                        className="min-h-[48px] rounded-md border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
                      >
                        <option value="">{t('admin.chooseReason')}</option>
                        {REJECT_REASONS.map((reason) => (
                          <option key={reason.value} value={reason.value}>
                            {t(reason.key)}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => void rejectSubmission(submission.id)}
                        disabled={
                          opportunityBusy === submission.id || !rejectReasons[submission.id]
                        }
                        data-testid={`admin-reject-${submission.id}`}
                        className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface disabled:opacity-50"
                      >
                        {t('admin.reject')}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <h3 className="mt-6 font-title">{t('admin.flaggedListings')}</h3>
            {flaggedListings.length === 0 ? (
              <p data-testid="admin-flagged-empty" className="mt-2 font-label text-label-md text-secondary-text">
                {t('admin.noFlagged')}
              </p>
            ) : (
              <ul className="mt-2 space-y-3">
                {flaggedListings.map((listing) => (
                  <li
                    key={listing.id}
                    data-testid="admin-flagged-row"
                    data-opportunity-id={listing.id}
                    className="rounded-lg border border-outline bg-surface-card p-4"
                  >
                    <p className="font-medium">{listing.title}</p>
                    <p className="font-label text-label-md text-secondary-text">{listing.organization}</p>
                    <p className="mt-1 font-label text-label-md text-secondary-text">
                      {t('admin.listingStatus')}: {listing.status} · {t('admin.openFlags')}:{' '}
                      {listing.open_flags}
                    </p>
                    {listing.deadline && (
                      <p className="font-label text-label-md text-secondary-text">
                        {t('admin.submissionDeadline')}: {listing.deadline}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void listingAction(listing.id, 'restore')}
                        disabled={opportunityBusy === listing.id}
                        data-testid={`admin-restore-${listing.id}`}
                        className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface disabled:opacity-50"
                      >
                        {t('admin.restore')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void listingAction(listing.id, 'hide')}
                        disabled={opportunityBusy === listing.id}
                        data-testid={`admin-hide-${listing.id}`}
                        className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface disabled:opacity-50"
                      >
                        {t('admin.hide')}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : selectedId ? (
          <section data-testid="admin-referral-detail" className="mt-5">
            <button
              type="button"
              onClick={() => {
                setSelectedId(null)
                setDetail(null)
              }}
              data-testid="admin-back"
              className="font-label text-label-md text-secondary-text underline"
            >
              {t('admin.backToInbox')}
            </button>

            {detailError && (
              <p role="alert" className="mt-3 text-body-md text-on-surface">
                {t('admin.notFound')}
              </p>
            )}

            {detail && (
              <>
                <h2 className="mt-3 font-headline text-headline-md">{t('admin.detailTitle')}</h2>
                <dl className="mt-2 grid grid-cols-2 gap-2 rounded-lg border border-outline bg-surface-card p-4 font-label text-label-md">
                  <dt className="text-secondary-text">{t('admin.need')}</dt>
                  <dd>{needLabel(t, detail.referral.need)}</dd>
                  <dt className="text-secondary-text">{t('admin.provider')}</dt>
                  <dd>{detail.referral.provider.name ?? t('admin.notFound')}</dd>
                  <dt className="text-secondary-text">{t('admin.channel')}</dt>
                  <dd data-testid="admin-detail-channel">{channelLabel(t, detail.referral.channel)}</dd>
                  <dt className="text-secondary-text">{t('admin.status')}</dt>
                  <dd data-testid="admin-detail-status">{statusLabel(t, detail.referral.status)}</dd>
                  <dt className="text-secondary-text">{t('admin.created')}</dt>
                  <dd>{detail.referral.created_on}</dd>
                </dl>

                <div className="mt-4 rounded-lg border border-outline bg-surface-card p-4">
                  <h3 className="font-title">{t('admin.fieldsShared')}</h3>
                  {Object.keys(detail.fields).length === 0 ? (
                    <p className="mt-2 font-label text-label-md text-secondary-text">{t('admin.noFields')}</p>
                  ) : (
                    <dl className="mt-2 grid grid-cols-2 gap-2 font-label text-label-md">
                      {Object.entries(detail.fields).map(([field, value]) => (
                        <div key={field} className="contents">
                          <dt className="text-secondary-text">{fieldLabel(t, field)}</dt>
                          <dd className="break-words">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {ADMIN_STATUSES.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setStatus(item.value)}
                      disabled={updating || detail.referral.status === item.value}
                      data-testid={item.testId}
                      className="min-h-[48px] rounded-md border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface disabled:opacity-50"
                    >
                      {t(item.key)}
                    </button>
                  ))}
                </div>
                {updating && <p className="mt-2 font-label text-label-md text-secondary-text">{t('admin.updating')}</p>}
                {updated && (
                  <p role="status" className="mt-2 flex items-center gap-1 font-label text-label-md text-primary">
                    <CheckIcon className="h-4 w-4" />
                    {t('admin.statusUpdated')}
                  </p>
                )}
              </>
            )}
          </section>
        ) : (
          <section data-testid="admin-inbox" className="mt-5">
            <h2 className="font-headline text-headline-md">{t('admin.inboxTitle')}</h2>
            {listError && (
              <p role="alert" className="mt-2 text-body-md text-on-surface">
                {t('admin.error')}
              </p>
            )}
            {referrals.length === 0 ? (
              <p className="mt-2 font-label text-label-md text-secondary-text">{t('admin.empty')}</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {referrals.map((referral) => (
                  <li key={referral.id}>
                    <button
                      type="button"
                      onClick={() => openReferral(referral.id)}
                      data-testid="admin-referral-row"
                      data-need={referral.need}
                      data-status={referral.status}
                      data-channel={referral.channel}
                      data-provider={referral.provider.name ?? ''}
                      className="flex w-full items-start justify-between gap-3 rounded-lg border border-outline bg-surface-card p-4 text-left"
                    >
                      <span>
                        <span className="block font-medium">
                          #{referral.seq} · {needLabel(t, referral.need)}
                        </span>
                        <span className="mt-0.5 block font-label text-label-md text-secondary-text">
                          {referral.provider.name ?? t('admin.notFound')} ·{' '}
                          {channelLabel(t, referral.channel)} · {referral.created_on}
                        </span>
                      </span>
                      <span className="rounded-full bg-sage-tint px-3 py-1 font-label text-label-md font-medium text-primary">
                        {statusLabel(t, referral.status)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  )
}
