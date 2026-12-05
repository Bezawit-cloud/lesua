import type { Db } from '../db.js'
import {
  decryptJson,
  encryptJson,
  generateCaseCode,
  hashPin,
  newId,
  verifyPin,
  normalizeCaseCode,
} from './crypto.js'
import type { SubmitInput } from './validation.js'

export class ReportError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ReportError'
  }
}

export function dayString(clock: () => Date): string {
  return clock().toISOString().slice(0, 10)
}

export interface ReportRow {
  id: string
  case_code: string
  pin_hash: string | null
  pathway: string
  age_group: string | null
  language: string | null
  created_on: string
}

export interface ReferralRow {
  id: string
  seq: number | string
  report_id: string
  destination_id: string
  channel: string
  need: string
  fields_shared: string[]
  payload_enc: string | null
  status: string
  acknowledged_on: string | null
  created_on: string
}

export interface ProviderRow {
  id: string
  name: string
  category: string[]
  description: Record<string, string> | null
  services: string[] | null
  languages: string[] | null
  phone: string | null
  website: string | null
  hours: string | null
  public_location: string | null
  city: string | null
  accepts_referrals: boolean
  verified_on: string | null
  verified_how: string | null
  crisis_card: boolean
}

export interface ReportDeps {
  db: Db
  key: Buffer
  clock: () => Date
  pinHashRounds: number
}

export async function findReportByCaseCode(db: Db, caseCode: string): Promise<ReportRow | null> {
  const canonical = normalizeCaseCode(caseCode)
  if (!canonical) return null
  const result = await db.query<ReportRow>(
    `select id, case_code, pin_hash, pathway, age_group, language,
            to_char(created_on, 'YYYY-MM-DD') as created_on
       from reports
      where case_code = $1`,
    [canonical],
  )
  return result.rows[0] ?? null
}

async function availableDestinations(
  tx: Db,
  destinationIds: string[],
): Promise<Array<{ id: string; accepts_referrals: boolean; is_active: boolean }>> {
  const result = await tx.query<{ id: string; accepts_referrals: boolean; is_active: boolean }>(
    `select id, accepts_referrals, is_active
       from providers
      where id = any($1::uuid[])`,
    [destinationIds],
  )
  return result.rows
}

async function chooseCaseCode(tx: Db): Promise<string> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const candidate = generateCaseCode()
    const existing = await tx.query('select 1 from reports where case_code = $1', [candidate])
    if (existing.rows.length === 0) return candidate
  }
  throw new ReportError('case_code_failed', 500, 'Could not create a case code.')
}

/**
 * Match a recovery word against stored hashes. She gets back only her case
 * code, and only when the word matches. Nothing is submitted or changed.
 */
export async function recoverCaseCode(
  deps: ReportDeps,
  recoveryWord: string,
): Promise<{ case_code: string; report_id: string } | null> {
  const rows = await deps.db.query<{ id: string; case_code: string; recovery_hash: string }>(
    `select id, case_code, recovery_hash from reports
      where recovery_hash is not null
      order by created_on`,
  )
  const candidates = rows.rows.slice(0, 500)
  for (const row of candidates) {
    if (await verifyPin(recoveryWord, row.recovery_hash)) {
      return { case_code: row.case_code, report_id: row.id }
    }
  }
  return null
}

export interface SubmitResult {
  case_code: string
  report_id: string
}

export async function submitReport(deps: ReportDeps, input: SubmitInput): Promise<SubmitResult> {
  const pinHash = await hashPin(input.pin, deps.pinHashRounds)
  const recoveryHash =
    input.recovery_word !== null && input.recovery_word !== undefined
      ? await hashPin(input.recovery_word, deps.pinHashRounds)
      : null
  const today = dayString(deps.clock)
  // Several referrals may share one destination (one per need).
  const destinationIds = [
    ...new Set(input.destinations.map((destination) => destination.destination_id)),
  ]

  return deps.db.transaction(async (tx) => {
    const available = await availableDestinations(tx, destinationIds)
    if (available.length !== destinationIds.length) {
      throw new ReportError('destination_not_available', 400, 'A chosen support destination is not available.')
    }
    for (const provider of available) {
      if (!provider.accepts_referrals || !provider.is_active) {
        throw new ReportError(
          'destination_not_available',
          400,
          'A chosen support destination is not accepting requests in this demo.',
        )
      }
    }

    const caseCode = await chooseCaseCode(tx)
    const reportId = newId()

    await tx.query(
      `insert into reports
         (id, case_code, pin_hash, recovery_hash, pathway, age_group, language, is_simulated, created_on)
       values ($1, $2, $3, $4, 'support_request', $5, $6, true, $7::date)`,
      [reportId, caseCode, pinHash, recoveryHash, input.age_group, input.language, today],
    )

    for (const destination of input.destinations) {
      const referralId = newId()
      const payload = encryptJson(deps.key, destination.fields, `referral:${referralId}`)
      const fieldNames = Object.keys(destination.fields)

      await tx.query(
        `insert into referrals
           (id, report_id, destination_id, channel, need, fields_shared, payload_enc,
            status, acknowledged_on, created_on)
         values ($1, $2, $3, $4, $5, $6::text[], $7, 'submitted', null, $8::date)`,
        [
          referralId,
          reportId,
          destination.destination_id,
          input.channel,
          destination.need,
          fieldNames,
          payload,
          today,
        ],
      )

      await tx.query(
        `insert into consent_records
           (id, referral_id, fields_consented, consent_text_version, consented_on)
         values ($1, $2, $3::text[], $4, $5::date)`,
        [
          newId(),
          referralId,
          destination.consent.fields_consented,
          destination.consent.consent_text_version,
          today,
        ],
      )

      await tx.query(
        `insert into status_events (id, referral_id, status, note, created_on)
         values ($1, $2, 'submitted', $3, $4::date)`,
        [newId(), referralId, 'Support request submitted.', today],
      )
    }

    return { case_code: caseCode, report_id: reportId }
  })
}

export interface StatusEventView {
  status: string
  note: string | null
  created_on: string
}

export interface StatusReferralView {
  id: string
  seq: number
  need: string
  status: string
  channel: string
  fields_shared: string[]
  created_on: string
  acknowledged_on: string | null
  destination: {
    id: string
    name: string
    phone: string | null
    website: string | null
    hours: string | null
    public_location: string | null
    city: string | null
  }
  events: StatusEventView[]
}

export async function statusForReport(db: Db, reportId: string): Promise<StatusReferralView[]> {
  const referrals = await db.query<{
    id: string
    seq: number | string
    need: string
    status: string
    channel: string
    fields_shared: string[]
    created_on: string
    acknowledged_on: string | null
    provider_id: string | null
    provider_name: string | null
    phone: string | null
    website: string | null
    hours: string | null
    public_location: string | null
    city: string | null
  }>(
    `select r.id, r.seq, r.need, r.status, r.channel, r.fields_shared,
            to_char(r.created_on, 'YYYY-MM-DD') as created_on,
            to_char(r.acknowledged_on, 'YYYY-MM-DD') as acknowledged_on,
            p.id as provider_id, p.name as provider_name, p.phone, p.website, p.hours,
            p.public_location, p.city
       from referrals r
       left join providers p on p.id = r.destination_id
      where r.report_id = $1
      order by r.seq`,
    [reportId],
  )

  const events = await db.query<{
    referral_id: string
    status: string
    note: string | null
    created_on: string
  }>(
    `select e.referral_id, e.status, e.note,
            to_char(e.created_on, 'YYYY-MM-DD') as created_on
       from status_events e
       join referrals r on r.id = e.referral_id
      where r.report_id = $1
      order by e.seq`,
    [reportId],
  )

  const byReferral = new Map<string, StatusEventView[]>()
  for (const event of events.rows) {
    const list = byReferral.get(event.referral_id) ?? []
    list.push({ status: event.status, note: event.note, created_on: event.created_on })
    byReferral.set(event.referral_id, list)
  }

  return referrals.rows.map((row) => ({
    id: row.id,
    seq: Number(row.seq),
    need: row.need,
    status: row.status,
    channel: row.channel,
    fields_shared: row.fields_shared,
    created_on: row.created_on,
    acknowledged_on: row.acknowledged_on,
    destination: {
      id: row.provider_id ?? '',
      name: row.provider_name ?? 'Unknown destination',
      phone: row.phone,
      website: row.website,
      hours: row.hours,
      public_location: row.public_location,
      city: row.city,
    },
    events: byReferral.get(row.id) ?? [],
  }))
}

export interface WithdrawRecipient {
  referral_id: string
  need: string
  status: string
  provider: {
    id: string
    name: string
    phone: string | null
    website: string | null
    hours: string | null
    public_location: string | null
  }
}

export type WithdrawResult =
  | { withdrawn: true; referral_ids: string[] }
  | { withdrawn: false; recipients: WithdrawRecipient[] }

export async function withdrawReport(deps: ReportDeps, reportId: string): Promise<WithdrawResult> {
  const today = dayString(deps.clock)

  return deps.db.transaction(async (tx) => {
    const referrals = await tx.query<{
      id: string
      destination_id: string
      need: string
      status: string
    }>(
      `select id, destination_id, need, status
         from referrals
        where report_id = $1
        order by seq
        for update`,
      [reportId],
    )

    if (referrals.rows.length === 0) {
      throw new ReportError('no_referrals', 409, 'This request has no referrals to withdraw.')
    }

    const blocking = referrals.rows.filter((row) => row.status !== 'submitted')
    if (blocking.length > 0) {
      const providers = await tx.query<{
        id: string
        name: string
        phone: string | null
        website: string | null
        hours: string | null
        public_location: string | null
      }>(
        `select id, name, phone, website, hours, public_location
           from providers
          where id = any($1::uuid[])`,
        [blocking.map((row) => row.destination_id)],
      )
      const byId = new Map(providers.rows.map((provider) => [provider.id, provider]))
      const recipients: WithdrawRecipient[] = blocking.map((row) => {
        const provider = byId.get(row.destination_id)
        return {
          referral_id: row.id,
          need: row.need,
          status: row.status,
          provider: {
            id: provider?.id ?? row.destination_id,
            name: provider?.name ?? 'Simulated recipient',
            phone: provider?.phone ?? null,
            website: provider?.website ?? null,
            hours: provider?.hours ?? null,
            public_location: provider?.public_location ?? null,
          },
        }
      })
      return { withdrawn: false, recipients }
    }

    const referralIds = referrals.rows.map((row) => row.id)
    await tx.query(
      `update referrals
          set status = 'withdrawn'
        where report_id = $1 and status = 'submitted'`,
      [reportId],
    )
    for (const referralId of referralIds) {
      await tx.query(
        `insert into status_events (id, referral_id, status, note, created_on)
         values ($1, $2, 'withdrawn', $3, $4::date)`,
        [newId(), referralId, 'Withdrawn by the person who submitted it.', today],
      )
    }

    return { withdrawn: true, referral_ids: referralIds }
  })
}

export async function listProviders(
  db: Db,
  category?: string,
  language?: string,
  options: { crisisCard?: boolean } = {},
): Promise<ProviderRow[]> {
  const crisisCard = options.crisisCard === true
  const result = await db.query<ProviderRow>(
    `select id, name, category, description, services, languages, phone, website, hours,
            public_location, city, accepts_referrals, crisis_card,
            to_char(verified_on, 'YYYY-MM-DD') as verified_on, verified_how
       from providers
      where is_active = true
        and ($1::text is null or $1 = any(category))
        and ($2::text is null or $2 = any(languages) or cardinality(languages) = 0)
        and (
          $3::boolean = false
          or (crisis_card = true and phone is not null
              and verified_how is not null
              and btrim(verified_how) <> '')
        )
      order by name`,
    [category ?? null, language ?? null, crisisCard],
  )
  return result.rows
}

/**
 * The provider that accepts support requests in the demo. Fetched from the
 * database; never hard-coded.
 */
export async function findAcceptingProvider(
  db: Db,
): Promise<{ id: string; name: string } | null> {
  const result = await db.query<{ id: string; name: string }>(
    `select id, name
       from providers
      where is_active = true
        and accepts_referrals = true
      order by name
      limit 1`,
  )
  return result.rows[0] ?? null
}

/**
 * Phone numbers that may appear in an assistant answer. A number is eligible
 * only when the provider is active and both verification fields are present.
 * Nothing else from the provider row is returned.
 */
export async function listVerifiedPhones(db: Db): Promise<string[]> {
  const result = await db.query<{ phone: string }>(
    `select phone
       from providers
      where is_active = true
        and phone is not null
        and verified_how is not null
        and btrim(verified_how) <> ''
      order by phone`,
  )
  return result.rows.map((row) => row.phone)
}

export interface AdminReferralRow extends ReferralRow {
  provider_name: string | null
  provider_phone: string | null
  provider_website: string | null
  provider_public_location: string | null
}

export async function listReferralsForAdmin(db: Db): Promise<AdminReferralRow[]> {
  const result = await db.query<AdminReferralRow>(
    `select r.id, r.seq, r.report_id, r.destination_id, r.channel, r.need,
            r.fields_shared, r.status,
            to_char(r.acknowledged_on, 'YYYY-MM-DD') as acknowledged_on,
            to_char(r.created_on, 'YYYY-MM-DD') as created_on,
            p.name as provider_name, p.phone as provider_phone,
            p.website as provider_website, p.public_location as provider_public_location
       from referrals r
       left join providers p on p.id = r.destination_id
      order by r.seq`,
  )
  return result.rows
}

export async function getReferralForAdmin(
  db: Db,
  referralId: string,
): Promise<AdminReferralRow | null> {
  const result = await db.query<AdminReferralRow>(
    `select r.id, r.seq, r.report_id, r.destination_id, r.channel, r.need,
            r.fields_shared, r.payload_enc, r.status,
            to_char(r.acknowledged_on, 'YYYY-MM-DD') as acknowledged_on,
            to_char(r.created_on, 'YYYY-MM-DD') as created_on,
            p.name as provider_name, p.phone as provider_phone,
            p.website as provider_website, p.public_location as provider_public_location
       from referrals r
       left join providers p on p.id = r.destination_id
      where r.id = $1`,
    [referralId],
  )
  return result.rows[0] ?? null
}

/** Only the keys in fields_shared are returned, even if the ciphertext has more. */
export function sharedFields(key: Buffer, referral: ReferralRow): Record<string, string> {
  if (!referral.payload_enc) return {}
  const payload = decryptJson<Record<string, unknown>>(
    key,
    referral.payload_enc,
    `referral:${referral.id}`,
  )
  const result: Record<string, string> = {}
  for (const field of referral.fields_shared) {
    const value = payload[field]
    if (typeof value === 'string') result[field] = value
  }
  return result
}

export async function recordAudit(
  db: Db,
  adminId: string,
  action: string,
  target: string,
  day: string,
): Promise<void> {
  await db.query(
    `insert into audit_log (admin_id, action, target, at)
     values ($1::uuid, $2, $3, $4::date)`,
    [adminId, action, target, day],
  )
}

export interface AdminStatusUpdate {
  referral: AdminReferralRow
  event_id: string
  status: string
}

export async function updateReferralStatus(
  deps: ReportDeps,
  referralId: string,
  status: 'received' | 'in_progress' | 'referred' | 'closed',
  audit: { adminId: string; action: string; target: string },
): Promise<AdminStatusUpdate | null> {
  const today = dayString(deps.clock)
  return deps.db.transaction(async (tx) => {
    const current = await tx.query<AdminReferralRow>(
      `select r.id, r.seq, r.report_id, r.destination_id, r.channel, r.need,
              r.fields_shared, r.payload_enc, r.status,
              to_char(r.acknowledged_on, 'YYYY-MM-DD') as acknowledged_on,
              to_char(r.created_on, 'YYYY-MM-DD') as created_on,
              p.name as provider_name, p.phone as provider_phone,
              p.website as provider_website, p.public_location as provider_public_location
         from referrals r
         left join providers p on p.id = r.destination_id
        where r.id = $1
        for update of r`,
      [referralId],
    )
    const referral = current.rows[0]
    if (!referral) {
      await recordAudit(tx, audit.adminId, audit.action, audit.target, today)
      return null
    }

    const eventId = newId()
    await tx.query(
      `insert into status_events (id, referral_id, status, note, created_on)
       values ($1, $2, $3, null, $4::date)`,
      [eventId, referralId, status, today],
    )
    await tx.query(
      `update referrals
          set status = $2,
              acknowledged_on = case
                when $2 = 'received' and acknowledged_on is null then $3::date
                else acknowledged_on
              end
        where id = $1`,
      [referralId, status, today],
    )
    await recordAudit(tx, audit.adminId, audit.action, audit.target, today)

    return {
      referral: { ...referral, status },
      event_id: eventId,
      status,
    }
  })
}
