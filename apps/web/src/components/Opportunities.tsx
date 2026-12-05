import { useEffect, useMemo, useState } from 'react'
import type { Language } from '../i18n'
import { ApiError } from '../lib/reportApi'
import { SewingWorkshop } from './CoverArt'
import {
  FLAG_REASONS,
  addSubmissionId,
  createOpportunitySubmission,
  fetchOpportunities,
  fetchSubmissionStatuses,
  flagOpportunity,
  isOpportunitySaved,
  readSavedOpportunityIds,
  readSubmissionIds,
  toggleOpportunitySaved,
  type Opportunity,
  type OpportunityCategory,
  type OpportunityFilters,
  type OpportunityFlagReason,
  type OpportunitySubmissionInput,
  type SubmissionStatus,
} from '../lib/opportunities'

interface OpportunitiesProps {
  language: Language
  t: (key: string) => string
  onBack: () => void
}

type View = 'overview' | 'list' | 'saved' | 'share' | 'submissions'

const EMPTY_FILTERS: OpportunityFilters = {
  q: '',
  location: '',
  remote: '',
  experience: '',
  employmentType: '',
  education: '',
}

const EMPTY_FORM: OpportunitySubmissionInput = {
  title: '',
  organization: '',
  category: 'job',
  description: '',
  apply_url: '',
  deadline: '',
  location: '',
  extra_info: '',
}

const CATEGORY_TILES: ReadonlyArray<{
  category: OpportunityCategory
  label: string
  testId: string
}> = [
  { category: 'job', label: 'opportunities.tileJob', testId: 'opportunities-tile-job' },
  { category: 'education', label: 'opportunities.tileEducation', testId: 'opportunities-tile-education' },
  { category: 'training', label: 'opportunities.tileTraining', testId: 'opportunities-tile-training' },
  {
    category: 'entrepreneurship',
    label: 'opportunities.tileEntrepreneurship',
    testId: 'opportunities-tile-entrepreneurship',
  },
]

function parseDeadline(value: string | null): Date | null {
  if (!value) return null
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

function daysUntil(value: string | null): number | null {
  const date = parseDeadline(value)
  if (!date) return null
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((date.getTime() - today.getTime()) / 86_400_000)
}

function isClosingSoon(value: string | null): boolean {
  const days = daysUntil(value)
  return days !== null && days >= 0 && days <= 7
}

function formatDate(value: string | null, language: Language): string {
  const date = parseDeadline(value)
  if (!date) return ''
  try {
    return new Intl.DateTimeFormat(language === 'am' ? 'am' : 'en', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date)
  } catch {
    return value ?? ''
  }
}

function categoryLabel(t: (key: string) => string, category: OpportunityCategory): string {
  switch (category) {
    case 'job':
      return t('opportunities.categoryJob')
    case 'education':
      return t('opportunities.categoryEducation')
    case 'training':
      return t('opportunities.categoryTraining')
    case 'entrepreneurship':
      return t('opportunities.categoryEntrepreneurship')
  }
}

function employmentLabel(t: (key: string) => string, value: string | null): string | null {
  switch (value) {
    case 'full_time':
      return t('opportunities.employmentFullTime')
    case 'part_time':
      return t('opportunities.employmentPartTime')
    case 'freelance':
      return t('opportunities.employmentFreelance')
    case 'internship':
      return t('opportunities.employmentInternship')
    case 'apprenticeship':
      return t('opportunities.employmentApprenticeship')
    case 'flexible':
      return t('opportunities.employmentFlexible')
    case 'self_employment':
      return t('opportunities.employmentSelfEmployment')
    default:
      return null
  }
}

function remoteLabel(t: (key: string) => string, value: string): string {
  switch (value) {
    case 'remote':
      return t('opportunities.remoteRemote')
    case 'hybrid':
      return t('opportunities.remoteHybrid')
    default:
      return t('opportunities.remoteOnSite')
  }
}

function experienceLabel(t: (key: string) => string, value: string): string {
  switch (value) {
    case 'none':
      return t('opportunities.experienceNone')
    case 'entry':
      return t('opportunities.experienceEntry')
    case 'mid':
      return t('opportunities.experienceMid')
    case 'senior':
      return t('opportunities.experienceSenior')
    default:
      return t('opportunities.experienceAny')
  }
}

function educationLabel(t: (key: string) => string, value: string): string {
  switch (value) {
    case 'none':
      return t('opportunities.educationNone')
    case 'secondary':
      return t('opportunities.educationSecondary')
    case 'diploma':
      return t('opportunities.educationDiploma')
    case 'degree':
      return t('opportunities.educationDegree')
    default:
      return t('opportunities.educationAny')
  }
}

export function Opportunities({ language, t, onBack }: OpportunitiesProps) {
  const [view, setView] = useState<View>('overview')
  const [category, setCategory] = useState<OpportunityCategory | null>(null)
  const [filters, setFilters] = useState<OpportunityFilters>(EMPTY_FILTERS)
  const [items, setItems] = useState<Opportunity[]>([])
  const [selected, setSelected] = useState<Opportunity | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [savedIds, setSavedIds] = useState<string[]>(() => readSavedOpportunityIds())
  const [reportingId, setReportingId] = useState<string | null>(null)
  const [reportStatus, setReportStatus] = useState<'idle' | 'sending' | 'thanks' | 'error'>(
    'idle',
  )
  const [form, setForm] = useState<OpportunitySubmissionInput>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<'phone' | 'rate' | 'generic' | null>(null)
  const [submittedId, setSubmittedId] = useState<string | null>(null)
  const [statuses, setStatuses] = useState<SubmissionStatus[]>([])
  const [statusLoading, setStatusLoading] = useState(false)
  const [statusFailed, setStatusFailed] = useState(false)

  useEffect(() => {
    setSelected(null)
  }, [language])

  useEffect(() => {
    if (view !== 'submissions') return
    const ids = readSubmissionIds()
    if (ids.length === 0) {
      setStatuses([])
      setStatusFailed(false)
      return
    }
    let active = true
    setStatusLoading(true)
    setStatusFailed(false)
    fetchSubmissionStatuses(ids)
      .then((next) => {
        if (active) setStatuses(next)
      })
      .catch(() => {
        if (active) setStatusFailed(true)
      })
      .finally(() => {
        if (active) setStatusLoading(false)
      })
    return () => {
      active = false
    }
  }, [view])

  useEffect(() => {
    if (selected || view === 'share' || view === 'submissions') return
    let active = true
    setLoading(true)
    setFailed(false)
    const query =
      view === 'list' ? { category: category ?? undefined, ...filters } : {}
    fetchOpportunities(language, query)
      .then((next) => {
        if (active) setItems(next)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [language, view, category, filters, selected])

  const closingSoon = useMemo(
    () => items.filter((item) => isClosingSoon(item.deadline)),
    [items],
  )
  const featured = useMemo(
    () => items.filter((item) => !isClosingSoon(item.deadline)).slice(0, 2),
    [items],
  )
  const savedItems = useMemo(
    () =>
      items
        .filter((item) => savedIds.includes(item.id))
        .sort((a, b) => (a.deadline ?? '9999-12-31').localeCompare(b.deadline ?? '9999-12-31')),
    [items, savedIds],
  )

  function openList(nextCategory: OpportunityCategory | null) {
    setCategory(nextCategory)
    setFilters(EMPTY_FILTERS)
    setView('list')
  }

  function openDetail(item: Opportunity) {
    setSelected(item)
    setReportingId(null)
    setReportStatus('idle')
  }

  function toggleSaved(id: string) {
    toggleOpportunitySaved(id)
    setSavedIds(readSavedOpportunityIds())
  }

  function updateFilter(key: keyof OpportunityFilters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  async function refresh() {
    const query = view === 'list' ? { category: category ?? undefined, ...filters } : {}
    try {
      setItems(await fetchOpportunities(language, query))
    } catch {
      // Keep the current list; a failed refresh never shows a raw error.
    }
  }

  async function submitReport(id: string, reason: OpportunityFlagReason) {
    setReportStatus('sending')
    try {
      await flagOpportunity(id, reason)
      await refresh()
      setReportStatus('thanks')
    } catch {
      setReportStatus('error')
    }
  }

  function openShare() {
    setForm(EMPTY_FORM)
    setSubmitError(null)
    setSubmittedId(null)
    setView('share')
  }

  function updateForm<K extends keyof OpportunitySubmissionInput>(
    key: K,
    value: OpportunitySubmissionInput[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function submitForm() {
    if (submitting) return
    setSubmitting(true)
    setSubmitError(null)
    try {
      const id = await createOpportunitySubmission(form, language)
      if (id) addSubmissionId(id)
      setSubmittedId(id || 'sent')
    } catch (error) {
      if (error instanceof ApiError && error.body?.error === 'phone_not_allowed') {
        setSubmitError('phone')
      } else if (error instanceof ApiError && error.status === 429) {
        setSubmitError('rate')
      } else {
        setSubmitError('generic')
      }
    } finally {
      setSubmitting(false)
    }
  }

  function statusLabel(status: string): string {
    switch (status) {
      case 'approved':
        return t('opportunities.statusApproved')
      case 'rejected':
        return t('opportunities.statusRejected')
      case 'in_review':
        return t('opportunities.statusInReview')
      default:
        return t('opportunities.statusPending')
    }
  }

  function reportPanel(id: string) {
    if (reportingId !== id) {
      return (
        <button
          type="button"
          onClick={() => {
            setReportingId(id)
            setReportStatus('idle')
          }}
          data-testid={`opportunity-report-${id}`}
          className="mt-3 inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
        >
          {t('opportunities.report')}
        </button>
      )
    }

    return (
      <div
        data-testid={`opportunity-report-panel-${id}`}
        className="mt-3 rounded-md border border-outline bg-surface p-3"
      >
        <p className="font-title text-title-md text-on-surface">{t('opportunities.reportTitle')}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {FLAG_REASONS.map((reason) => (
            <button
              key={reason.key}
              type="button"
              disabled={reportStatus === 'sending'}
              onClick={() => void submitReport(id, reason.key)}
              data-testid={`opportunity-report-reason-${id}-${reason.key}`}
              className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface disabled:opacity-60"
            >
              {t(reason.label)}
            </button>
          ))}
        </div>
        {reportStatus === 'thanks' && (
          <p
            role="status"
            data-testid={`opportunity-report-thanks-${id}`}
            className="mt-2 font-label text-label-md text-secondary-text"
          >
            {t('opportunities.reportThanks')}
          </p>
        )}
        {reportStatus === 'error' && (
          <p role="alert" className="mt-2 font-label text-label-md text-secondary-text">
            {t('opportunities.reportError')}
          </p>
        )}
      </div>
    )
  }

  function saveButton(item: Opportunity) {
    const saved = savedIds.includes(item.id) || isOpportunitySaved(item.id)
    return (
      <button
        type="button"
        onClick={() => toggleSaved(item.id)}
        data-testid={`opportunity-save-${item.id}`}
        className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
      >
        {saved ? t('opportunities.savedButton') : t('opportunities.save')}
      </button>
    )
  }

  function card(item: Opportunity) {
    const employment = employmentLabel(t, item.employment_type)
    return (
      <article
        key={item.id}
        data-testid="opportunity-card"
        data-opportunity-id={item.id}
        className="rounded-lg border border-outline bg-surface-card p-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-surface px-3 py-1 font-label text-label-md text-secondary-text">
            {t('common.sample')}
          </span>
          {item.charges_fee && (
            <span
              data-testid="opportunity-fee-badge"
              className="rounded-full bg-rose-tint px-3 py-1 font-label text-label-md text-on-surface"
            >
              {t('opportunities.feeBadge')}
            </span>
          )}
          {isClosingSoon(item.deadline) && (
            <span className="rounded-full bg-sage-tint px-3 py-1 font-label text-label-md text-on-surface">
              {t('opportunities.closingTag')}
            </span>
          )}
        </div>

        <h2 className="mt-2 font-title text-title-md text-on-surface">{item.title}</h2>
        <p className="text-label-md text-secondary-text">{item.organization}</p>
        <p className="mt-1 font-label text-label-md text-secondary-text">
          {categoryLabel(t, item.category)}
          {employment ? ` · ${employment}` : ''} · {remoteLabel(t, item.remote_status)}
        </p>
        <p className="mt-1 font-label text-label-md text-secondary-text">
          {item.location} · {t('opportunities.deadline')}:{' '}
          {item.deadline ? formatDate(item.deadline, language) : t('opportunities.noDeadline')}
        </p>
        <p className="mt-1 font-label text-label-md text-secondary-text">
          {item.verified_on
            ? `${t('opportunities.listedOn')} ${formatDate(item.verified_on, language)}`
            : t('opportunities.notListedYet')}
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {saveButton(item)}
          <button
            type="button"
            onClick={() => openDetail(item)}
            data-testid={`opportunity-details-${item.id}`}
            className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary"
          >
            {t('opportunities.details')}
          </button>
        </div>

        {reportPanel(item.id)}
      </article>
    )
  }

  if (selected) {
    const employment = employmentLabel(t, selected.employment_type)
    return (
      <section data-testid="opportunity-detail" className="pb-8">
        <button
          type="button"
          onClick={() => setSelected(null)}
          data-testid="opportunity-detail-back"
          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
        >
          {t('opportunities.back')}
        </button>

        <div className="mt-4 rounded-lg border border-outline bg-surface-card p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-surface px-3 py-1 font-label text-label-md text-secondary-text">
              {t('common.sample')}
            </span>
            {selected.charges_fee && (
              <span
                data-testid="opportunity-fee-badge"
                className="rounded-full bg-rose-tint px-3 py-1 font-label text-label-md text-on-surface"
              >
                {t('opportunities.feeBadge')}
              </span>
            )}
          </div>

          <h1 className="mt-2 font-headline text-display-lg-mobile text-on-surface">{selected.title}</h1>
          <p className="text-label-md text-secondary-text">{selected.organization}</p>
          <p className="mt-1 font-label text-label-md text-secondary-text">
            {categoryLabel(t, selected.category)}
            {employment ? ` · ${employment}` : ''} · {remoteLabel(t, selected.remote_status)}
          </p>
          <p className="mt-1 font-label text-label-md text-secondary-text">
            {selected.verified_on
              ? `${t('opportunities.listedOn')} ${formatDate(selected.verified_on, language)}`
              : t('opportunities.notListedYet')}
          </p>

          <p className="mt-3 text-body-md leading-relaxed text-on-surface">
            {selected.description}
          </p>

          <dl className="mt-4 space-y-3">
            <DetailRow label={t('opportunities.eligibility')} value={selected.eligibility || '—'} />
            <DetailRow label={t('opportunities.cost')} value={selected.cost || '—'} />
            <DetailRow
              label={t('opportunities.deadline')}
              value={
                selected.deadline
                  ? formatDate(selected.deadline, language)
                  : t('opportunities.noDeadline')
              }
            />
            <DetailRow
              label={t('opportunities.location')}
              value={`${selected.location} · ${remoteLabel(t, selected.remote_status)}`}
            />
            <DetailRow
              label={t('opportunities.experience')}
              value={experienceLabel(t, selected.experience_level)}
            />
            <DetailRow
              label={t('opportunities.education')}
              value={educationLabel(t, selected.education_required)}
            />
            <DetailRow
              label={t('opportunities.organization')}
              value={selected.organization || '—'}
            />
          </dl>

          {/^https?:\/\//i.test(selected.apply_url) ? (
            <a
              data-testid="opportunity-apply"
              href={selected.apply_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-[48px] items-center rounded-full bg-surface px-4 py-2 font-label text-label-md text-primary underline"
            >
              {t('opportunities.officialSource')}
            </a>
          ) : selected.apply_url ? (
            <p
              data-testid="opportunity-apply"
              className="rounded-md border border-outline bg-surface px-4 py-3 text-body-md text-secondary-text"
            >
              {t('opportunities.source')}: {selected.apply_url}
            </p>
          ) : (
            <p
              data-testid="opportunity-apply"
              className="rounded-md border border-outline bg-surface px-4 py-3 text-body-md text-secondary-text"
            >
              {t('opportunities.sampleNoLink')}
            </p>
          )}
          <p
            data-testid="opportunity-standing-notice"
            className="mt-3 min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
          >
            {t('opportunities.standingNotice')}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {saveButton(selected)}
          </div>
          {reportPanel(selected.id)}
        </div>
      </section>
    )
  }

  return (
    <section data-testid="opportunities" className="pb-8">
      <button
        type="button"
        onClick={view === 'overview' ? onBack : () => setView('overview')}
        data-testid="opportunities-back"
        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
      >
        {view === 'overview' ? t('common.back') : t('opportunities.back')}
      </button>

      {view === 'overview' && (
        <div data-testid="opportunities-overview">
          <h1 className="mt-4 font-headline text-display-lg-mobile text-on-surface">{t('opportunities.title')}</h1>
          <p className="mt-1 text-base leading-relaxed text-secondary-text">
            {t('opportunities.intro')}
          </p>
          <SewingWorkshop className="mt-4 h-32 w-full rounded-lg border border-outline" alt={t('illustration.sewing')} />

          {loading && <p className="mt-4 rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md text-secondary-text">{t('opportunities.loading')}</p>}
          {failed && (
            <p role="alert" className="mt-4 rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md text-secondary-text">
              {t('opportunities.error')}
            </p>
          )}

          {!loading && !failed && (
            <>
              {featured.length > 0 && (
                <div className="mt-5">
                  <h2 className="font-headline text-headline-md text-on-surface">{t('opportunities.featured')}</h2>
                  <div className="mt-3 space-y-3">{featured.map(card)}</div>
                </div>
              )}

              {closingSoon.length > 0 && (
                <div className="mt-5" data-testid="opportunities-closing">
                  <h2 className="font-headline text-headline-md text-on-surface">{t('opportunities.closingSoon')}</h2>
                  <div className="mt-3 space-y-3">{closingSoon.map(card)}</div>
                </div>
              )}

              <div className="mt-5 grid grid-cols-2 gap-3">
                {CATEGORY_TILES.map((tile) => (
                  <button
                    key={tile.category}
                    type="button"
                    onClick={() => openList(tile.category)}
                    data-testid={tile.testId}
                    className="rounded-lg border border-outline bg-surface-card p-4 text-left"
                  >
                    <span className="text-base font-medium">{t(tile.label)}</span>
                  </button>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openList(null)}
                  data-testid="opportunities-all"
                  className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
                >
                  {t('opportunities.all')}
                </button>
                <button
                  type="button"
                  onClick={() => setView('saved')}
                  data-testid="opportunities-saved-link"
                  className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
                >
                  {t('opportunities.saved')}
                </button>
                <button
                  type="button"
                  onClick={() => setView('submissions')}
                  data-testid="opportunities-my-submissions"
                  className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
                >
                  {t('opportunities.mySubmissions')}
                </button>
              </div>

              <div className="mt-4 rounded-lg border border-outline bg-surface-card p-4">
                <p className="text-base font-medium">{t('opportunities.share')}</p>
                <p className="mt-1 font-label text-label-md text-secondary-text">
                  {t('opportunities.shareIntro')}
                </p>
                <button
                  type="button"
                  onClick={openShare}
                  data-testid="opportunities-share"
                  className="mt-3 min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary"
                >
                  {t('opportunities.share')}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {view === 'list' && (
        <div data-testid="opportunities-list">
          <h1 className="mt-4 font-headline text-display-lg-mobile text-on-surface">
            {category ? categoryLabel(t, category) : t('opportunities.all')}
          </h1>

          <div className="mt-4 space-y-3 rounded-lg border border-outline bg-surface-card p-4">
            <label className="block">
              <span className="font-label text-label-md text-secondary-text">
                {t('opportunities.search')}
              </span>
              <input
                type="search"
                value={filters.q ?? ''}
                onChange={(event) => updateFilter('q', event.target.value)}
                placeholder={t('opportunities.searchPlaceholder')}
                data-testid="opportunities-search"
                className="mt-1 w-full rounded-xl border border-outline px-3 py-2 text-base"
              />
            </label>
            <label className="block">
              <span className="font-label text-label-md text-secondary-text">
                {t('opportunities.location')}
              </span>
              <input
                type="text"
                value={filters.location ?? ''}
                onChange={(event) => updateFilter('location', event.target.value)}
                placeholder={t('opportunities.locationPlaceholder')}
                data-testid="opportunities-location"
                className="mt-1 w-full rounded-xl border border-outline px-3 py-2 text-base"
              />
            </label>

            <FilterSelect
              label={t('opportunities.remote')}
              value={filters.remote ?? ''}
              onChange={(value) => updateFilter('remote', value)}
              testId="opportunities-remote"
              options={[
                { value: '', label: t('opportunities.remoteAny') },
                { value: 'remote', label: t('opportunities.remoteRemote') },
                { value: 'on_site', label: t('opportunities.remoteOnSite') },
                { value: 'hybrid', label: t('opportunities.remoteHybrid') },
              ]}
            />
            <FilterSelect
              label={t('opportunities.experience')}
              value={filters.experience ?? ''}
              onChange={(value) => updateFilter('experience', value)}
              testId="opportunities-experience"
              options={[
                { value: '', label: t('opportunities.experienceAny') },
                { value: 'none', label: t('opportunities.experienceNone') },
                { value: 'entry', label: t('opportunities.experienceEntry') },
                { value: 'mid', label: t('opportunities.experienceMid') },
                { value: 'senior', label: t('opportunities.experienceSenior') },
              ]}
            />
            <FilterSelect
              label={t('opportunities.employment')}
              value={filters.employmentType ?? ''}
              onChange={(value) => updateFilter('employmentType', value)}
              testId="opportunities-employment"
              options={[
                { value: '', label: t('opportunities.employmentAny') },
                { value: 'full_time', label: t('opportunities.employmentFullTime') },
                { value: 'part_time', label: t('opportunities.employmentPartTime') },
                { value: 'freelance', label: t('opportunities.employmentFreelance') },
                { value: 'internship', label: t('opportunities.employmentInternship') },
                { value: 'apprenticeship', label: t('opportunities.employmentApprenticeship') },
                { value: 'flexible', label: t('opportunities.employmentFlexible') },
                { value: 'self_employment', label: t('opportunities.employmentSelfEmployment') },
              ]}
            />
            <FilterSelect
              label={t('opportunities.education')}
              value={filters.education ?? ''}
              onChange={(value) => updateFilter('education', value)}
              testId="opportunities-education"
              options={[
                { value: '', label: t('opportunities.educationAny') },
                { value: 'none', label: t('opportunities.educationNone') },
                { value: 'secondary', label: t('opportunities.educationSecondary') },
                { value: 'diploma', label: t('opportunities.educationDiploma') },
                { value: 'degree', label: t('opportunities.educationDegree') },
              ]}
            />
            <button
              type="button"
              onClick={() => setFilters(EMPTY_FILTERS)}
              data-testid="opportunities-clear-filters"
              className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
            >
              {t('opportunities.clearFilters')}
            </button>
          </div>

          {loading && <p className="mt-4 rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md text-secondary-text">{t('opportunities.loading')}</p>}
          {failed && (
            <p role="alert" className="mt-4 rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md text-secondary-text">
              {t('opportunities.error')}
            </p>
          )}
          {!loading && !failed && items.length === 0 && (
            <p className="mt-4 rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md text-secondary-text">{t('opportunities.noResults')}</p>
          )}
          <div className="mt-4 space-y-3">{items.map(card)}</div>
        </div>
      )}

      {view === 'saved' && (
        <div data-testid="opportunities-saved">
          <h1 className="mt-4 font-headline text-display-lg-mobile text-on-surface">{t('opportunities.savedTitle')}</h1>
          {loading && <p className="mt-4 rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md text-secondary-text">{t('opportunities.loading')}</p>}
          {failed && (
            <p role="alert" className="mt-4 rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md text-secondary-text">
              {t('opportunities.error')}
            </p>
          )}
          {!loading && !failed && savedItems.length === 0 && (
            <p className="mt-4 rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md text-secondary-text">{t('opportunities.savedEmpty')}</p>
          )}
          <div className="mt-4 space-y-3">{savedItems.map(card)}</div>
        </div>
      )}

      {view === 'share' && (
        <div data-testid="opportunities-share-form">
          <button
            type="button"
            onClick={() => setView('overview')}
            data-testid="share-back"
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
          >
            {t('opportunities.back')}
          </button>
          <h1 className="mt-4 font-headline text-display-lg-mobile text-on-surface">{t('opportunities.share')}</h1>

          {submittedId ? (
            <div
              data-testid="share-success"
              className="mt-4 rounded-lg border border-outline bg-surface-card p-4"
            >
              <h2 className="font-headline text-headline-md text-on-surface">{t('opportunities.submittedTitle')}</h2>
              <p className="mt-2 text-body-md leading-relaxed text-on-surface">
                {t('opportunities.submittedBody')}
              </p>
              <p className="mt-2 inline-flex min-h-[28px] items-center rounded-full bg-sage-tint px-3 py-1 font-label text-label-md text-on-surface">
                {t('opportunities.submittedPending')}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setView('submissions')}
                  data-testid="share-view-submissions"
                  className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary"
                >
                  {t('opportunities.viewSubmissions')}
                </button>
                <button
                  type="button"
                  onClick={() => setView('overview')}
                  data-testid="share-back-to-opportunities"
                  className="min-h-[48px] rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
                >
                  {t('opportunities.backToOpportunities')}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-3 rounded-lg border border-outline bg-surface-card p-4">
              <p
                data-testid="share-notice"
                className="rounded-md border border-outline bg-sage-tint px-3 py-2 text-body-md leading-relaxed text-on-surface"
              >
                {t('opportunities.shareNotice')}
              </p>
              <p
                data-testid="share-phone-warning"
                className="rounded-md border border-outline bg-rose-tint px-3 py-2 font-label text-label-md text-on-surface"
              >
                {t('opportunities.sharePhoneWarning')}
              </p>

              <TextField
                label={t('opportunities.formTitle')}
                value={form.title}
                onChange={(value) => updateForm('title', value)}
                testId="share-title"
              />
              <TextField
                label={t('opportunities.formOrganization')}
                value={form.organization}
                onChange={(value) => updateForm('organization', value)}
                testId="share-organization"
              />
              <FilterSelect
                label={t('opportunities.formCategory')}
                value={form.category}
                onChange={(value) => updateForm('category', value as OpportunityCategory)}
                testId="share-category"
                options={[
                  { value: 'job', label: t('opportunities.categoryJob') },
                  { value: 'education', label: t('opportunities.categoryEducation') },
                  { value: 'training', label: t('opportunities.categoryTraining') },
                  {
                    value: 'entrepreneurship',
                    label: t('opportunities.categoryEntrepreneurship'),
                  },
                ]}
              />
              <TextAreaField
                label={t('opportunities.formDescription')}
                value={form.description}
                onChange={(value) => updateForm('description', value)}
                testId="share-description"
              />
              <TextField
                label={t('opportunities.formSource')}
                value={form.apply_url}
                onChange={(value) => updateForm('apply_url', value)}
                testId="share-source"
              />
              <TextField
                label={t('opportunities.formDeadline')}
                value={form.deadline}
                onChange={(value) => updateForm('deadline', value)}
                testId="share-deadline"
                type="date"
              />
              <TextField
                label={t('opportunities.formLocation')}
                value={form.location}
                onChange={(value) => updateForm('location', value)}
                testId="share-location"
              />
              <TextAreaField
                label={t('opportunities.formExtra')}
                value={form.extra_info}
                onChange={(value) => updateForm('extra_info', value)}
                testId="share-extra"
              />

              {submitError && (
                <p
                  role="alert"
                  data-testid="share-error"
                  className="font-label text-label-md text-on-surface"
                >
                  {submitError === 'phone'
                    ? t('opportunities.phoneError')
                    : t('opportunities.submitError')}
                </p>
              )}

              <button
                type="button"
                onClick={() => void submitForm()}
                disabled={submitting}
                data-testid="share-submit"
                className="min-h-[48px] rounded-full bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary disabled:opacity-60"
              >
                {submitting ? t('opportunities.submitting') : t('opportunities.submit')}
              </button>
            </div>
          )}
        </div>
      )}

      {view === 'submissions' && (
        <div data-testid="opportunities-submissions">
          <button
            type="button"
            onClick={() => setView('overview')}
            data-testid="submissions-back"
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-outline bg-surface-card px-4 py-2 font-label text-label-md text-on-surface"
          >
            {t('opportunities.back')}
          </button>
          <h1 className="mt-4 font-headline text-display-lg-mobile text-on-surface">{t('opportunities.mySubmissions')}</h1>

          {statusLoading && (
            <p className="mt-4 rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md text-secondary-text">{t('opportunities.loading')}</p>
          )}
          {statusFailed && (
            <p role="alert" className="mt-4 rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md text-secondary-text">
              {t('opportunities.error')}
            </p>
          )}
          {!statusLoading && !statusFailed && statuses.length === 0 && (
            <p data-testid="submissions-empty" className="mt-4 rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md text-secondary-text">
              {t('opportunities.noSubmissions')}
            </p>
          )}
          <ul className="mt-4 space-y-3">
            {statuses.map((submission) => (
              <li
                key={submission.id}
                data-testid="submission-status-row"
                data-status={submission.status}
                data-submission-id={submission.id}
                className="rounded-lg border border-outline bg-surface-card p-4"
              >
                <p className="text-body-md text-on-surface">
                  {t('opportunities.submissionStatus')}: {statusLabel(submission.status)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-label text-label-md font-semibold uppercase tracking-wide text-secondary-text">{label}</dt>
      <dd className="mt-0.5 text-base text-on-surface">{value}</dd>
    </div>
  )
}

function FilterSelect({
  label,
  value,
  onChange,
  testId,
  options,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  testId: string
  options: ReadonlyArray<{ value: string; label: string }>
}) {
  return (
    <label className="block">
      <span className="font-label text-label-md text-secondary-text">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        data-testid={testId}
        className="mt-1 w-full rounded-lg border border-outline bg-surface-card px-3 py-2 text-base"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function TextField({
  label,
  value,
  onChange,
  testId,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (value: string) => void
  testId: string
  type?: 'text' | 'date' | 'url'
}) {
  return (
    <label className="block">
      <span className="font-label text-label-md text-secondary-text">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        data-testid={testId}
        className="mt-1 w-full rounded-xl border border-outline px-3 py-2 text-base"
      />
    </label>
  )
}

function TextAreaField({
  label,
  value,
  onChange,
  testId,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  testId: string
}) {
  return (
    <label className="block">
      <span className="font-label text-label-md text-secondary-text">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        data-testid={testId}
        rows={4}
        className="mt-1 w-full rounded-xl border border-outline px-3 py-2 text-base"
      />
    </label>
  )
}
