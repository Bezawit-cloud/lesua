import { Hono } from 'hono'
import type { MiddlewareHandler } from 'hono'
import bcrypt from 'bcryptjs'
import type { Db } from '../db.js'
import {
  clearAdminCookie,
  createAdminSession,
  readAdminSession,
  setAdminCookie,
  type AdminSession,
} from '../admin/session.js'
import {
  dayString,
  getReferralForAdmin,
  listReferralsForAdmin,
  recordAudit,
  sharedFields,
  updateReferralStatus,
  type AdminReferralRow,
  type ReportDeps,
} from '../report/store.js'
import { constantTimeEqual } from '../report/crypto.js'
import {
  dismissFlag,
  listOpenFlags,
  removeFlagTarget,
  restrictFlagAuthor,
  warnFlag,
} from '../community/store.js'
import { readJsonBody } from '../http.js'
import {
  SUBMISSION_REJECT_REASONS,
  approveSubmission,
  hideListing,
  isSubmissionRejectReason,
  listFlaggedListings,
  listPendingSubmissions,
  rejectSubmission,
  restoreListing,
} from '../opportunities/submissions.js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ADMIN_STATUSES = new Set(['received', 'in_progress', 'referred', 'closed'] as const)

export interface AdminRouteDeps {
  db: Db
  report: ReportDeps
  clock: () => Date
  sessionSecret: Buffer
  adminEmail: string
  adminPasswordHash: string
  isProduction: boolean
}

type AdminEnv = { Variables: { admin: AdminSession } }

function providerOf(row: AdminReferralRow): Record<string, unknown> {
  return {
    id: row.destination_id,
    name: row.provider_name,
    phone: row.provider_phone,
    website: row.provider_website,
    public_location: row.provider_public_location,
  }
}

function referralSummary(row: AdminReferralRow): Record<string, unknown> {
  return {
    id: row.id,
    seq: Number(row.seq),
    report_id: row.report_id,
    channel: row.channel,
    need: row.need,
    status: row.status,
    fields_shared: row.fields_shared,
    created_on: row.created_on,
    acknowledged_on: row.acknowledged_on,
    simulated: true,
    provider: providerOf(row),
  }
}

export function createAdminRoutes(deps: AdminRouteDeps): Hono<AdminEnv> {
  const routes = new Hono<AdminEnv>()

  const requireAdmin: MiddlewareHandler<AdminEnv> = async (c, next) => {
    const session = readAdminSession(c, deps.sessionSecret, deps.clock)
    if (!session) {
      return c.json({ error: 'unauthorized', message: 'Admin login is required.' }, 401)
    }
    c.set('admin', session)
    await next()
  }

  routes.post('/login', async (c) => {
    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    if (
      typeof json.body !== 'object' ||
      json.body === null ||
      Array.isArray(json.body) ||
      typeof (json.body as Record<string, unknown>).email !== 'string' ||
      typeof (json.body as Record<string, unknown>).password !== 'string'
    ) {
      return c.json({ error: 'invalid_login', message: 'Email and password are required.' }, 400)
    }

    if (!deps.adminEmail || !deps.adminPasswordHash) {
      return c.json(
        { error: 'admin_not_configured', message: 'Admin login is not configured on this server.' },
        503,
      )
    }

    const email = (json.body as Record<string, string>).email
    const password = (json.body as Record<string, string>).password

    const emailMatches = constantTimeEqual(email.trim().toLowerCase(), deps.adminEmail.trim().toLowerCase())
    // Always run the password check so a wrong email does not answer faster.
    const passwordMatches = await bcrypt
      .compare(password, deps.adminPasswordHash)
      .catch(() => false)

    if (!emailMatches || !passwordMatches) {
      return c.json(
        { error: 'invalid_credentials', message: 'Email or password is incorrect.' },
        401,
      )
    }

    const { token, session } = createAdminSession(deps.adminEmail, deps.sessionSecret, deps.clock)
    setAdminCookie(c, token, deps.isProduction)
    return c.json({ ok: true, admin: { email: session.sub } })
  })

  routes.post('/logout', (c) => {
    clearAdminCookie(c)
    return c.json({ ok: true })
  })

  routes.use('/referrals', requireAdmin)
  routes.use('/referrals/*', requireAdmin)
  routes.use('/flags', requireAdmin)
  routes.use('/flags/*', requireAdmin)
  routes.use('/opportunity-submissions', requireAdmin)
  routes.use('/opportunity-submissions/*', requireAdmin)
  routes.use('/opportunities', requireAdmin)
  routes.use('/opportunities/*', requireAdmin)

  routes.get('/referrals', async (c) => {
    const admin = c.get('admin')
    const rows = await listReferralsForAdmin(deps.db)
    await recordAudit(
      deps.db,
      admin.admin_id,
      'referrals.list',
      'referrals',
      dayString(deps.clock),
    )
    return c.json({ referrals: rows.map(referralSummary) })
  })

  routes.get('/referrals/:id', async (c) => {
    const admin = c.get('admin')
    const id = c.req.param('id')
    if (!UUID.test(id)) {
      return c.json({ error: 'not_found', message: 'Referral not found.' }, 404)
    }

    const row = await getReferralForAdmin(deps.db, id)
    await recordAudit(
      deps.db,
      admin.admin_id,
      'referral.read',
      id,
      dayString(deps.clock),
    )
    if (!row) {
      return c.json({ error: 'not_found', message: 'Referral not found.' }, 404)
    }

    let fields: Record<string, string>
    try {
      fields = sharedFields(deps.report.key, row)
    } catch {
      return c.json(
        { error: 'payload_unreadable', message: 'This referral payload could not be read.' },
        422,
      )
    }

    return c.json({
      referral: referralSummary(row),
      fields,
      fields_shared: row.fields_shared,
      payload_available: row.payload_enc !== null && row.payload_enc !== undefined,
    })
  })

  routes.post('/referrals/:id/status', async (c) => {
    const admin = c.get('admin')
    const id = c.req.param('id')
    if (!UUID.test(id)) {
      return c.json({ error: 'not_found', message: 'Referral not found.' }, 404)
    }

    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    const body = json.body
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return c.json({ error: 'invalid_status', message: 'Choose a status.' }, 400)
    }
    const status = (body as Record<string, unknown>).status
    if (typeof status !== 'string' || !ADMIN_STATUSES.has(status as 'received')) {
      return c.json(
        {
          error: 'invalid_status',
          message: 'Status must be received, in_progress, referred or closed.',
        },
        400,
      )
    }

    const updated = await updateReferralStatus(
      deps.report,
      id,
      status as 'received' | 'in_progress' | 'referred' | 'closed',
      {
        adminId: admin.admin_id,
        action: 'referral.status',
        target: id,
      },
    )
    if (!updated) {
      return c.json({ error: 'not_found', message: 'Referral not found.' }, 404)
    }

    return c.json({
      ok: true,
      referral: referralSummary(updated.referral),
      event_id: updated.event_id,
      status: updated.status,
    })
  })

  routes.get('/flags', async (c) => {
    const admin = c.get('admin')
    const flags = await listOpenFlags(deps.db)
    await recordAudit(
      deps.db,
      admin.admin_id,
      'content_flags.list',
      'content_flags',
      dayString(deps.clock),
    )
    return c.json({ flags })
  })

  routes.post('/flags/:id/dismiss', async (c) => {
    const admin = c.get('admin')
    const id = c.req.param('id')
    if (!UUID.test(id)) {
      return c.json({ error: 'not_found', message: 'Flag not found.' }, 404)
    }
    const ok = await dismissFlag(deps.db, id, admin.admin_id, dayString(deps.clock))
    if (!ok) return c.json({ error: 'not_found', message: 'Flag not found.' }, 404)
    return c.json({ ok: true })
  })

  routes.post('/flags/:id/warn', async (c) => {
    const admin = c.get('admin')
    const id = c.req.param('id')
    if (!UUID.test(id)) {
      return c.json({ error: 'not_found', message: 'Flag not found.' }, 404)
    }
    const ok = await warnFlag(deps.db, id, admin.admin_id, dayString(deps.clock))
    if (!ok) return c.json({ error: 'not_found', message: 'Flag not found.' }, 404)
    return c.json({ ok: true })
  })

  routes.post('/flags/:id/restrict', async (c) => {
    const admin = c.get('admin')
    const id = c.req.param('id')
    if (!UUID.test(id)) {
      return c.json({ error: 'not_found', message: 'Flag not found.' }, 404)
    }
    const ok = await restrictFlagAuthor(deps.db, id, admin.admin_id, dayString(deps.clock))
    if (!ok) return c.json({ error: 'not_found', message: 'Flag not found.' }, 404)
    return c.json({ ok: true })
  })

  routes.post('/flags/:id/remove', async (c) => {
    const admin = c.get('admin')
    const id = c.req.param('id')
    if (!UUID.test(id)) {
      return c.json({ error: 'not_found', message: 'Flag not found.' }, 404)
    }
    const result = await removeFlagTarget(deps.db, id, admin.admin_id, dayString(deps.clock))
    if (result === 'not_found') {
      return c.json({ error: 'not_found', message: 'Flag not found.' }, 404)
    }
    if (result === 'invalid_target') {
      return c.json(
        { error: 'invalid_target', message: 'Remove applies only to posts and replies.' },
        400,
      )
    }
    return c.json({ ok: true })
  })

  routes.get('/opportunity-submissions', async (c) => {
    const admin = c.get('admin')
    const submissions = await listPendingSubmissions(deps.db)
    await recordAudit(
      deps.db,
      admin.admin_id,
      'opportunity_submissions.list',
      'opportunity_submissions',
      dayString(deps.clock),
    )
    return c.json({ submissions })
  })

  routes.get('/opportunities/flagged', async (c) => {
    const admin = c.get('admin')
    const listings = await listFlaggedListings(deps.db)
    await recordAudit(
      deps.db,
      admin.admin_id,
      'opportunity_flags.list',
      'opportunities',
      dayString(deps.clock),
    )
    return c.json({ listings })
  })

  routes.post('/opportunity-submissions/:id/approve', async (c) => {
    const admin = c.get('admin')
    const id = c.req.param('id')
    if (!UUID.test(id)) {
      return c.json({ error: 'not_found', message: 'Submission not found.' }, 404)
    }
    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    if (typeof json.body !== 'object' || json.body === null || Array.isArray(json.body)) {
      return c.json({ error: 'invalid_approval', message: 'Send a verified choice.' }, 400)
    }
    const verified = (json.body as Record<string, unknown>).verified === true

    const result = await approveSubmission(deps.db, id.toLowerCase(), {
      adminId: admin.admin_id,
      verified,
      today: dayString(deps.clock),
    })
    if (!result) {
      return c.json({ error: 'not_found', message: 'Submission not found.' }, 404)
    }
    return c.json({ ok: true, opportunity_id: result.opportunityId })
  })

  routes.post('/opportunity-submissions/:id/reject', async (c) => {
    const admin = c.get('admin')
    const id = c.req.param('id')
    if (!UUID.test(id)) {
      return c.json({ error: 'not_found', message: 'Submission not found.' }, 404)
    }
    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    if (typeof json.body !== 'object' || json.body === null || Array.isArray(json.body)) {
      return c.json({ error: 'invalid_reason', message: 'Choose a reason code.' }, 400)
    }
    const reason = (json.body as Record<string, unknown>).reason
    if (typeof reason !== 'string' || !isSubmissionRejectReason(reason)) {
      return c.json(
        {
          error: 'invalid_reason',
          message: `Choose one of ${SUBMISSION_REJECT_REASONS.join(', ')}.`,
        },
        400,
      )
    }

    const ok = await rejectSubmission(deps.db, id.toLowerCase(), {
      adminId: admin.admin_id,
      reason,
      today: dayString(deps.clock),
    })
    if (!ok) {
      return c.json({ error: 'not_found', message: 'Submission not found.' }, 404)
    }
    return c.json({ ok: true, reason })
  })

  routes.post('/opportunities/:id/restore', async (c) => {
    const admin = c.get('admin')
    const id = c.req.param('id')
    if (!UUID.test(id)) {
      return c.json({ error: 'not_found', message: 'Listing not found.' }, 404)
    }
    const ok = await restoreListing(deps.db, id.toLowerCase(), {
      adminId: admin.admin_id,
      today: dayString(deps.clock),
    })
    if (!ok) {
      return c.json({ error: 'not_found', message: 'Listing not found.' }, 404)
    }
    return c.json({ ok: true })
  })

  routes.post('/opportunities/:id/hide', async (c) => {
    const admin = c.get('admin')
    const id = c.req.param('id')
    if (!UUID.test(id)) {
      return c.json({ error: 'not_found', message: 'Listing not found.' }, 404)
    }
    const ok = await hideListing(deps.db, id.toLowerCase(), {
      adminId: admin.admin_id,
      today: dayString(deps.clock),
    })
    if (!ok) {
      return c.json({ error: 'not_found', message: 'Listing not found.' }, 404)
    }
    return c.json({ ok: true })
  })

  return routes
}
