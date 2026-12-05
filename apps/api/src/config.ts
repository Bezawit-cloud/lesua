import { config as loadDotenv } from 'dotenv'
import bcrypt from 'bcryptjs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Load the repo-root .env in dev. In production the platform supplies env vars.
const here = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(here, '../../..')
loadDotenv({ path: path.join(repoRoot, '.env'), quiet: true })

// A fixed, public key for local development only. It must never be used with
// real data, and production refuses to start without REPORT_ENC_KEY.
export const DEV_REPORT_ENC_KEY = 'BbEIEwhGQXgiGCzL5eXQa/1ASCJy3kRb8dtCUh9GxBA='

// The dev/e2e admin login from .env.example and scripts/e2e-server.ts.
export const DEV_ADMIN_EMAIL = 'admin@example.invalid'
export const DEV_ADMIN_PASSWORD_HASH =
  '$2b$10$Ht0g7443iNX9sj/c5IJr0umXBvUHfzwpgc5EM2miLrrxde0Dx1ju6'
const DEV_ADMIN_PASSWORDS = ['leswa-dev-admin', 'leswa-e2e-admin'] as const

function text(name: string, fallback = ''): string {
  return process.env[name] ?? fallback
}

function flag(name: string, fallback: boolean): boolean {
  return text(name, fallback ? 'true' : 'false').trim().toLowerCase() === 'true'
}

const nodeEnv = text('NODE_ENV', 'development')

export const config = {
  nodeEnv,
  port: Number.parseInt(text('PORT', '8787'), 10),
  databaseUrl: text('DATABASE_URL', 'postgres://leswa:leswa@127.0.0.1:5432/leswa'),
  aiProvider: text('AI_PROVIDER', 'mock'),
  addisBaseUrl: text('ADDIS_BASE_URL', 'https://api.addisassistant.com'),
  // Read but never logged or returned. Empty until a real key exists.
  addisApiKey: text('ADDIS_API_KEY'),
  // Off by default. Mock and cached behaviour are forced when this is false.
  liveAi: text('LIVE_AI', 'false').trim().toLowerCase() === 'true',
  // Starter knowledge is draft. Dev uses it by default; production requires an
  // explicit ALLOW_DRAFT_KNOWLEDGE=true.
  allowDraftKnowledge: flag('ALLOW_DRAFT_KNOWLEDGE', nodeEnv !== 'production'),
  // Community writes can be switched off without a deploy.
  communityWriteEnabled: flag('COMMUNITY_WRITE_ENABLED', nodeEnv !== 'production'),
  // Kept explicit in production even though the web client decides the view.
  binawkewRotation: text('BINAWKEW_ROTATION', 'on').trim().toLowerCase(),
  allowLegalDraftCards: flag('ALLOW_LEGAL_DRAFT_CARDS', false),
  encryptionKey: text('ENCRYPTION_KEY'),
  // Base64-encoded 32-byte AES-256-GCM key for per-referral payloads.
  reportEncKey: text('REPORT_ENC_KEY'),
  // Signs session/HMAC material. Required in production; never logged.
  serverSecret: text('SERVER_SECRET'),
  adminEmail: text('ADMIN_EMAIL'),
  adminPasswordHash: text('ADMIN_PASSWORD_HASH'),
  // Optional. When absent, SERVER_SECRET (or REPORT_ENC_KEY in dev) is used.
  adminSessionSecret: text('ADMIN_SESSION_SECRET'),
  telegramBotToken: text('TELEGRAM_BOT_TOKEN'),
  telegramWebhookSecret: text('TELEGRAM_WEBHOOK_SECRET'),
  miniAppUrl: text('MINI_APP_URL'),
  webDist: text('WEB_DIST', 'apps/web/dist'),
  isProduction: nodeEnv === 'production',
} as const

export function encryptionKeyBytes(): Buffer {
  if (!/^[0-9a-f]{64}$/i.test(config.encryptionKey)) {
    throw new Error('ENCRYPTION_KEY must be 64 hex characters (32 bytes)')
  }
  return Buffer.from(config.encryptionKey, 'hex')
}

/**
 * Resolve the AES-256-GCM key for referral payloads.
 *
 * - Production: REPORT_ENC_KEY is required and must decode to exactly 32 bytes.
 * - Development/test: a clearly marked dev key is used when it is absent.
 *
 * The error message never includes the key value.
 */
export function reportKeyBytes(override?: Buffer | string): Buffer {
  const raw = override ?? config.reportEncKey
  if (raw === undefined || raw === null || raw === '') {
    if (config.isProduction) {
      throw new Error('REPORT_ENC_KEY is required in production (32 bytes, base64)')
    }
    return Buffer.from(DEV_REPORT_ENC_KEY, 'base64')
  }

  if (Buffer.isBuffer(raw)) {
    if (raw.length !== 32) {
      throw new Error('REPORT_ENC_KEY must decode to exactly 32 bytes')
    }
    return Buffer.from(raw)
  }

  if (typeof raw !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) {
    throw new Error('REPORT_ENC_KEY must be base64 (32 bytes)')
  }

  const key = Buffer.from(raw, 'base64')
  if (key.length !== 32) {
    throw new Error('REPORT_ENC_KEY must decode to exactly 32 bytes')
  }
  return key
}

function isDevDatabaseUrl(value: string): boolean {
  try {
    const url = new URL(value)
    const host = url.hostname.toLowerCase()
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host === 'db' ||
      host === 'postgres'
    )
  } catch {
    // An unparseable URL is not a usable production database URL.
    return true
  }
}

function isDevAdminHash(hash: string): boolean {
  if (hash === DEV_ADMIN_PASSWORD_HASH) return true
  for (const password of DEV_ADMIN_PASSWORDS) {
    try {
      if (bcrypt.compareSync(password, hash)) return true
    } catch {
      // A malformed hash is handled by the login route, not here.
    }
  }
  return false
}

/**
 * Production configuration problems, as variable names only. Never includes a
 * value, so it is safe to print and to return from a startup check.
 */
export function productionConfigProblems(env: NodeJS.ProcessEnv = process.env): string[] {
  const problems: string[] = []
  const required = [
    'REPORT_ENC_KEY',
    'SERVER_SECRET',
    'ADMIN_EMAIL',
    'ADMIN_PASSWORD_HASH',
    'DATABASE_URL',
  ]
  for (const name of required) {
    if (!env[name] || env[name]!.trim() === '') problems.push(`${name} is missing`)
  }

  if (env.REPORT_ENC_KEY === DEV_REPORT_ENC_KEY) {
    problems.push('REPORT_ENC_KEY is the public development key')
  }

  const email = (env.ADMIN_EMAIL ?? '').trim().toLowerCase()
  if (email === DEV_ADMIN_EMAIL || email.endsWith('@example.invalid')) {
    problems.push('ADMIN_EMAIL is a development address')
  }
  if (env.ADMIN_PASSWORD_HASH && isDevAdminHash(env.ADMIN_PASSWORD_HASH)) {
    problems.push('ADMIN_PASSWORD_HASH is a development password')
  }

  if (env.DATABASE_URL && isDevDatabaseUrl(env.DATABASE_URL)) {
    problems.push('DATABASE_URL points at a local development database')
  }

  // These three must be set explicitly in production, even to their defaults.
  for (const name of [
    'COMMUNITY_WRITE_ENABLED',
    'BINAWKEW_ROTATION',
    'ALLOW_DRAFT_KNOWLEDGE',
  ]) {
    if (env[name] === undefined || env[name]!.trim() === '') {
      problems.push(`${name} must be set explicitly`)
    }
  }

  return problems
}

/** Called once at process start. Throws in production if config is unsafe. */
export function assertStartupConfig(env: NodeJS.ProcessEnv = process.env): void {
  reportKeyBytes()
  if (env.NODE_ENV !== 'production') return

  const problems = productionConfigProblems(env)
  if (problems.length > 0) {
    throw new Error(`Production configuration is invalid: ${problems.join('; ')}`)
  }
}
