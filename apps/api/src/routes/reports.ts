import { Hono } from 'hono'
import type { Context } from 'hono'
import type { DraftStore } from '../report/drafts.js'
import { DUMMY_PIN_HASH, lockoutKey, normalizeCaseCode, verifyPin } from '../report/crypto.js'
import type { PinLockout } from '../report/lockout.js'
import {
  ReportError,
  findReportByCaseCode,
  recoverCaseCode,
  submitReport,
  statusForReport,
  withdrawReport,
  type ReportDeps,
  type ReportRow,
} from '../report/store.js'
import { validateCaseAndPin, validateSubmitBody } from '../report/validation.js'
import { readJsonBody } from '../http.js'

export interface ReportRouteDeps {
  report: ReportDeps
  lockout: PinLockout
  drafts: DraftStore
}

const GENERIC_INVALID = {
  error: 'invalid_case_or_pin',
  message: 'The case code or PIN is incorrect.',
}

const LOCKED_MESSAGE =
  'Too many incorrect attempts. Status and withdraw are locked for 15 minutes.'

function lockedResponse(c: Context, retryAfterSeconds: number): Response {
  c.header('Retry-After', String(retryAfterSeconds))
  return c.json(
    {
      error: 'lookup_locked',
      message: LOCKED_MESSAGE,
      retry_after_seconds: retryAfterSeconds,
    },
    429,
  )
}

async function authenticateCase(
  c: Context,
  deps: ReportRouteDeps,
  body: unknown,
): Promise<{ ok: true; report: ReportRow } | { ok: false; response: Response }> {
  const parsed = validateCaseAndPin(body)
  if (!parsed.ok) {
    return {
      ok: false,
      response: c.json({ error: parsed.error, message: parsed.message }, parsed.status),
    }
  }

  const key = lockoutKey(parsed.case_code)
  const lock = deps.lockout.check(key)
  if (lock.locked) {
    return { ok: false, response: lockedResponse(c, lock.retryAfterSeconds) }
  }

  const canonical = normalizeCaseCode(parsed.case_code)
  const report = canonical ? await findReportByCaseCode(deps.report.db, canonical) : null
  // Always run bcrypt, even for a missing case code, so the timing is similar.
  const pinMatches = await verifyPin(parsed.pin, report?.pin_hash ?? DUMMY_PIN_HASH)

  if (!report || !pinMatches) {
    const failure = deps.lockout.fail(key)
    if (failure.locked) {
      return { ok: false, response: lockedResponse(c, failure.retryAfterSeconds) }
    }
    return { ok: false, response: c.json(GENERIC_INVALID, 401) }
  }

  deps.lockout.succeed(key)
  return { ok: true, report }
}

export function createReportRoutes(deps: ReportRouteDeps): Hono {
  const routes = new Hono()

  routes.post('/submit', async (c) => {
    const json = await readJsonBody(c)
    if (!json.ok) return json.response

    const validation = validateSubmitBody(json.body)
    if (!validation.ok) {
      return c.json(
        {
          error: validation.error,
          message: validation.message,
          ...(validation.stop_code ? { stop_code: validation.stop_code } : {}),
        },
        validation.status,
      )
    }

    try {
      const result = await submitReport(deps.report, validation.value)
      // The submit response intentionally contains only the case code.
      return c.json({ case_code: result.case_code }, 201)
    } catch (error) {
      if (error instanceof ReportError) {
        return c.json({ error: error.code, message: error.message }, error.status as 400)
      }
      throw error
    }
  })


  // Recover the case code with the optional personal recovery word.
  // Nothing is submitted or changed here; the response is generic either way.
  routes.post('/recover', async (c) => {
    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    const body = json.body as Record<string, unknown>
    const raw = typeof body.recovery_word === 'string' ? body.recovery_word.trim().toLowerCase() : ''
    if (raw.length < 3 || raw.length > 64) {
      return c.json({ found: false }, 200)
    }
    try {
      const recovered = await recoverCaseCode(deps.report, raw)
      if (!recovered) return c.json({ found: false }, 200)
      // The recovery word stands in for the PIN only for reading the status.
      const referrals = await statusForReport(deps.report.db, recovered.report_id)
      const withdrawable =
        referrals.length > 0 && referrals.every((referral) => referral.status === 'submitted')
      const recipientHasReceived = referrals.some((referral) =>
        ['received', 'in_progress', 'referred', 'closed'].includes(referral.status),
      )
      return c.json(
        {
          found: true,
          case_code: recovered.case_code,
          status: {
            case_code: recovered.case_code,
            withdrawable,
            recipient_has_received: recipientHasReceived,
            referrals,
          },
        },
        200,
      )
    } catch {
      return c.json({ found: false }, 200)
    }
  })

  routes.post('/status', async (c) => {
    const json = await readJsonBody(c)
    if (!json.ok) return json.response

    const auth = await authenticateCase(c, deps, json.body)
    if (!auth.ok) return auth.response

    const referrals = await statusForReport(deps.report.db, auth.report.id)
    const withdrawable =
      referrals.length > 0 && referrals.every((referral) => referral.status === 'submitted')
    const recipientHasReceived = referrals.some((referral) =>
      ['received', 'in_progress', 'referred', 'closed'].includes(referral.status),
    )

    return c.json({
      case_code: auth.report.case_code,
      withdrawable,
      recipient_has_received: recipientHasReceived,
      referrals,
    })
  })

  routes.post('/withdraw', async (c) => {
    const json = await readJsonBody(c)
    if (!json.ok) return json.response

    const auth = await authenticateCase(c, deps, json.body)
    if (!auth.ok) return auth.response

    const result = await withdrawReport(deps.report, auth.report.id)
    if (result.withdrawn) {
      return c.json({
        withdrawn: true,
        case_code: auth.report.case_code,
        message:
          'Your support request was withdrawn before a recipient received it. It is kept as withdrawn, not deleted.',
      })
    }

    return c.json(
      {
        error: 'recipient_has_it',
        message:
          'A simulated recipient already has this request, so it cannot be withdrawn or erased. You can contact the recipient directly using the public contact below.',
        recipients: result.recipients,
      },
      409,
    )
  })

  routes.post('/draft', async (c) => {
    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    if (typeof json.body !== 'object' || json.body === null || Array.isArray(json.body)) {
      return c.json({ error: 'invalid_draft', message: 'A draft must be a JSON object.' }, 400)
    }
    return c.json(deps.drafts.create(json.body), 201)
  })

  routes.patch('/:draft', async (c) => {
    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    if (typeof json.body !== 'object' || json.body === null || Array.isArray(json.body)) {
      return c.json({ error: 'invalid_draft', message: 'A draft must be a JSON object.' }, 400)
    }
    const updated = deps.drafts.update(c.req.param('draft'), json.body)
    if (!updated) {
      return c.json(
        { error: 'draft_expired', message: 'This draft is no longer available.' },
        404,
      )
    }
    return c.json(updated)
  })

  return routes
}
