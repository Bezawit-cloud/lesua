import type { Db } from '../db.js'
import { recordAudit } from '../report/store.js'

export const SUBMISSION_REJECT_REASONS = [
  'scam',
  'expired',
  'no_official_source',
  'duplicate',
  'fee_required',
  'other',
] as const

export type SubmissionRejectReason = (typeof SUBMISSION_REJECT_REASONS)[number]

export interface SubmissionInput {
  category: string
  title: string
  organization: string
  description: string
  apply_url: string
  deadline: string | null
  location: string
  extra_info: string
  language: 'am' | 'en'
}

export interface SubmissionStatusRow {
  id: string
  status: string
  reject_reason: string | null
}

export interface AdminSubmissionRow extends SubmissionInput {
  id: string
  status: string
  created_on: string
}

export interface FlaggedListingRow {
  id: string
  title: string
  organization: string
  status: string
  deadline: string | null
  open_flags: number
}

interface PendingSubmissionRow extends SubmissionInput {
  id: string
}

export function isSubmissionRejectReason(value: string): value is SubmissionRejectReason {
  return (SUBMISSION_REJECT_REASONS as readonly string[]).includes(value)
}

export async function createSubmission(db: Db, input: SubmissionInput): Promise<string> {
  const result = await db.query<{ id: string }>(
    `insert into opportunity_submissions
       (submitted_by, category, title, organization, description, apply_url,
        deadline, location, extra_info, status, language)
     values (null, $1, $2, $3, $4, $5, $6::date, $7, $8, 'pending', $9)
     returning id`,
    [
      input.category,
      input.title,
      input.organization,
      input.description,
      input.apply_url,
      input.deadline,
      input.location,
      input.extra_info,
      input.language,
    ],
  )
  return result.rows[0].id
}

/**
 * Status only: no title, description, source or any other content is returned,
 * even for an id supplied by the caller.
 */
export async function getSubmissionStatuses(
  db: Db,
  ids: readonly string[],
): Promise<SubmissionStatusRow[]> {
  if (ids.length === 0) return []
  const placeholders = ids.map((_, index) => `$${index + 1}`).join(', ')
  const result = await db.query<SubmissionStatusRow>(
    `select id, status, reject_reason
       from opportunity_submissions
      where id in (${placeholders})`,
    ids,
  )
  return result.rows
}

export async function listPendingSubmissions(db: Db): Promise<AdminSubmissionRow[]> {
  const result = await db.query<AdminSubmissionRow>(
    `select id, category, title, organization, description, apply_url,
            to_char(deadline, 'YYYY-MM-DD') as deadline, location, extra_info,
            language, status, to_char(created_at, 'YYYY-MM-DD') as created_on
       from opportunity_submissions
      where status = 'pending'
      order by created_at asc, id asc`,
  )
  return result.rows
}

function submissionText(value: string | null | undefined): string {
  return typeof value === 'string' ? value : ''
}

export interface ApproveResult {
  opportunityId: string
}

export async function approveSubmission(
  db: Db,
  id: string,
  options: { adminId: string; verified: boolean; today: string },
): Promise<ApproveResult | null> {
  return db.transaction(async (tx) => {
    const found = await tx.query<PendingSubmissionRow>(
      `select id, category, title, organization, description, apply_url,
              to_char(deadline, 'YYYY-MM-DD') as deadline, location, extra_info, language
         from opportunity_submissions
        where id = $1 and status = 'pending'
        for update`,
      [id],
    )
    const submission = found.rows[0]
    if (!submission) return null

    const amharic = submission.language === 'am'
    const title = submissionText(submission.title)
    const organization = submissionText(submission.organization)
    const description = submissionText(submission.description)
    const location = submissionText(submission.location)
    const applyUrl = submissionText(submission.apply_url)
    const source = applyUrl.trim() === '' ? 'Community submission' : applyUrl
    const verifiedOn = options.verified ? options.today : null
    const verifiedHow = options.verified ? 'admin review' : null

    const inserted = await tx.query<{ id: string }>(
      `insert into opportunities
         (category, title, organization, description, location, deadline, apply_url,
          source, employer_type, charges_fee, requires_travel, verified_on,
          verified_how, is_sample, created_by, approved_by, approved_on, status,
          title_am, title_en, organization_am, organization_en,
          description_am, description_en, location_am, location_en)
       values
         ($1, $2, $3, $4, $5, $6::date, $7, $8, 'other', false, false,
          $9::date, $10, $11, 'submission', $12, $13::date, 'approved',
          $14, $15, $16, $17, $18, $19, $20, $21)
       returning id`,
      [
        submission.category,
        title,
        organization,
        description,
        location,
        submission.deadline,
        applyUrl,
        source,
        verifiedOn,
        verifiedHow,
        !options.verified,
        options.adminId,
        options.today,
        amharic ? title : null,
        amharic ? null : title,
        amharic ? organization : null,
        amharic ? null : organization,
        amharic ? description : null,
        amharic ? null : description,
        amharic ? location : null,
        amharic ? null : location,
      ],
    )
    const opportunityId = inserted.rows[0].id

    await tx.query(
      `update opportunity_submissions
          set status = 'approved', reject_reason = null,
              reviewed_by = $2, reviewed_on = $3::date,
              published_opportunity_id = $4
        where id = $1`,
      [id, options.adminId, options.today, opportunityId],
    )
    await recordAudit(
      tx,
      options.adminId,
      'opportunity_submission.approve',
      id,
      options.today,
    )

    return { opportunityId }
  })
}

export async function rejectSubmission(
  db: Db,
  id: string,
  options: { adminId: string; reason: SubmissionRejectReason; today: string },
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const updated = await tx.query(
      `update opportunity_submissions
          set status = 'rejected', reject_reason = $2,
              reviewed_by = $3, reviewed_on = $4::date
        where id = $1 and status = 'pending'
        returning id`,
      [id, options.reason, options.adminId, options.today],
    )
    if (updated.rows.length === 0) return false
    await recordAudit(
      tx,
      options.adminId,
      'opportunity_submission.reject',
      id,
      options.today,
    )
    return true
  })
}

export async function listFlaggedListings(db: Db): Promise<FlaggedListingRow[]> {
  const result = await db.query<FlaggedListingRow>(
    `select o.id, o.title, coalesce(o.organization, '') as organization, o.status,
            to_char(o.deadline, 'YYYY-MM-DD') as deadline, f.open_flags
       from opportunities o
       join (
         select opportunity_id, count(*)::int as open_flags
           from opportunity_flags
          where status = 'open'
          group by opportunity_id
         having count(*) >= 3
       ) f on f.opportunity_id = o.id
      order by f.open_flags desc, o.title asc`,
  )
  return result.rows
}

export async function restoreListing(
  db: Db,
  id: string,
  options: { adminId: string; today: string },
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const listing = await tx.query('select 1 from opportunities where id = $1', [id])
    if (listing.rows.length === 0) return false
    await tx.query(
      `update opportunity_flags set status = 'dismissed'
        where opportunity_id = $1 and status = 'open'`,
      [id],
    )
    await tx.query(
      `update opportunities set status = 'approved'
        where id = $1 and status = 'hidden'`,
      [id],
    )
    await recordAudit(tx, options.adminId, 'opportunity.restore', id, options.today)
    return true
  })
}

export async function hideListing(
  db: Db,
  id: string,
  options: { adminId: string; today: string },
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const updated = await tx.query(
      `update opportunities set status = 'hidden' where id = $1 returning id`,
      [id],
    )
    if (updated.rows.length === 0) return false
    await recordAudit(tx, options.adminId, 'opportunity.hide', id, options.today)
    return true
  })
}
