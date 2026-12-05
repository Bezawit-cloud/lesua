import { Hono } from 'hono'
import type { Context } from 'hono'
import { serveStatic } from '@hono/node-server/serve-static'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { createAiAdapter } from './ai/index.js'
import type { AiAdapter } from './ai/types.js'
import { reportKeyBytes, config } from './config.js'
import { getDb, checkDb, type Db } from './db.js'
import { requestLogger } from './logger.js'
import { resolveSessionSecret } from './admin/session.js'
import { DraftStore } from './report/drafts.js'
import { PinLockout } from './report/lockout.js'
import { createPrivacyRateLimit, type RateLimitOptions } from './security/rate-limit.js'
import { createReportRoutes } from './routes/reports.js'
import { createProviderRoutes } from './routes/providers.js'
import { createAdminRoutes } from './routes/admin.js'
import { createAiRoutes } from './routes/ai.js'
import { createAssistantRoutes } from './routes/assistant.js'
import { createUssdRoutes } from './routes/ussd.js'
import { createCommunityRoutes } from './routes/community.js'
import { createCardRoutes } from './routes/cards.js'
import { createOpportunityRoutes } from './routes/opportunities.js'
import { createOpportunitySubmissionRoutes } from './routes/opportunity-submissions.js'
import { createTelegramRoutes } from './routes/telegram.js'
import { securityHeaders } from './security/headers.js'

export interface AppOptions {
  webDist?: string
  db?: Db
  clock?: () => Date
  reportKey?: Buffer | string
  adminEmail?: string
  adminPasswordHash?: string
  adminSessionSecret?: string | Buffer
  pinHashRounds?: number
  draftTtlMs?: number
  rateLimit?: Partial<RateLimitOptions> | false
  ai?: AiAdapter
  allowDraftKnowledge?: boolean
  communityWriteEnabled?: boolean
  telegramBotToken?: string
  telegramWebhookSecret?: string
  miniAppUrl?: string
}

export function createApp(options: AppOptions = {}): Hono {
  const app = new Hono()
  const ai = options.ai ?? createAiAdapter()
  const db = options.db ?? getDb()
  const clock = options.clock ?? (() => new Date())
  const reportKey = reportKeyBytes(options.reportKey)
  const sessionSecret = resolveSessionSecret(
    options.adminSessionSecret ?? (config.adminSessionSecret || config.serverSecret),
    reportKey,
  )

  // Request logger first: it records method, path and status only.
  app.use('*', requestLogger)
  app.use('*', securityHeaders)

  // No client identifier is used or stored by this limiter.
  if (options.rateLimit !== false) {
    app.use('*', createPrivacyRateLimit({ ...options.rateLimit, now: clock }))
  }

  const webDist = path.resolve(options.webDist ?? config.webDist)
  const indexPath = path.join(webDist, 'index.html')
  const hasBuild = existsSync(indexPath)

  // Serve built assets when they exist. Missing paths fall through to the routes.
  if (hasBuild) {
    app.use('*', serveStatic({ root: webDist }))
  }

  app.get('/health', async (c) => {
    const state = await checkDb()
    return c.json({
      status: 'ok',
      db: state,
      ai: ai.provider,
      liveAi: ai.provider === 'live',
    })
  })

  // Readiness checks the database but returns no detail, driver message or
  // connection information.
  app.get('/ready', async (c) => {
    const state = await checkDb()
    if (state !== 'up') {
      return c.json({ status: 'not_ready' }, 503)
    }
    return c.json({ status: 'ready' })
  })

  app.route('/', createAiRoutes(ai, { webDist }))
  app.route(
    '/',
    createTelegramRoutes({
      botToken: options.telegramBotToken ?? config.telegramBotToken,
      webhookSecret: options.telegramWebhookSecret ?? config.telegramWebhookSecret,
      miniAppUrl: options.miniAppUrl ?? config.miniAppUrl,
    }),
  )
  app.route(
    '/assistant',
    createAssistantRoutes({
      db,
      ai,
      allowDraftKnowledge: options.allowDraftKnowledge ?? config.allowDraftKnowledge,
    }),
  )

  const reportDeps = {
    db,
    key: reportKey,
    clock,
    pinHashRounds: options.pinHashRounds ?? 10,
  }

  app.route(
    '/reports',
    createReportRoutes({
      report: reportDeps,
      lockout: new PinLockout(clock),
      drafts: new DraftStore(clock, options.draftTtlMs),
    }),
  )
  app.route(
    '/',
    createUssdRoutes({
      db,
      report: reportDeps,
    }),
  )
  app.route(
    '/',
    createCommunityRoutes({
      db,
      deviceSecret: reportKey,
      writeEnabled: options.communityWriteEnabled ?? config.communityWriteEnabled,
    }),
  )
  app.route('/cards', createCardRoutes(db))
  app.route('/opportunities', createOpportunityRoutes(db))
  app.route('/', createOpportunitySubmissionRoutes(db))
  app.route('/providers', createProviderRoutes(db))
  app.route(
    '/admin',
    createAdminRoutes({
      db,
      report: reportDeps,
      clock,
      sessionSecret,
      adminEmail: options.adminEmail ?? config.adminEmail,
      adminPasswordHash: options.adminPasswordHash ?? config.adminPasswordHash,
      isProduction: config.isProduction,
    }),
  )

  if (hasBuild) {
    // Read index.html per request. The web bundle is rebuilt during development
    // and each build changes the hashed asset names; caching the HTML at startup
    // would serve an old asset path that no longer exists.
    const renderIndex = (c: Context) => {
      try {
        const html = readFileSync(indexPath, 'utf8')
        c.header('Cache-Control', 'no-store')
        return c.html(html)
      } catch {
        return c.json({ error: 'not_found' }, 404)
      }
    }
    app.get('*', (c) => {
      const requestPath = c.req.path
      // The admin SPA lives at /admin. Its API routes are below /admin/*.
      if (requestPath === '/admin' || requestPath === '/admin/') {
        return renderIndex(c)
      }
      if (
        requestPath === '/health' ||
        requestPath === '/ready' ||
        requestPath.startsWith('/api/') ||
        requestPath === '/auth' ||
        requestPath.startsWith('/auth/') ||
        requestPath === '/telegram' ||
        requestPath.startsWith('/telegram/') ||
        requestPath === '/stt' ||
        requestPath === '/tts' ||
        requestPath === '/ussd' ||
        requestPath === '/ussd-sim' ||
        requestPath === '/posts' ||
        requestPath === '/flags' ||
        requestPath === '/cards' ||
        requestPath.startsWith('/cards/') ||
        requestPath === '/opportunities' ||
        requestPath.startsWith('/opportunities/') ||
        requestPath === '/opportunity-submissions' ||
        requestPath.startsWith('/opportunity-submissions/') ||
        requestPath.startsWith('/assistant') ||
        requestPath.startsWith('/reports') ||
        requestPath === '/providers' ||
        requestPath.startsWith('/providers/') ||
        requestPath.startsWith('/admin/')
      ) {
        return c.json({ error: 'not_found' }, 404)
      }
      // A missing built asset must never fall back to HTML: the browser would
      // receive text/html for a module script and refuse to execute it.
      if (requestPath.startsWith('/assets/')) {
        return c.json({ error: 'not_found' }, 404)
      }
      return renderIndex(c)
    })
  } else {
    app.notFound((c) => c.json({ error: 'not_found' }, 404))
  }

  app.onError((error, c) => {
    // Never echo the error message: it can contain request data.
    console.error(`unhandled_error ${error.name}`)
    return c.json({ error: 'internal_error' }, 500)
  })

  return app
}
