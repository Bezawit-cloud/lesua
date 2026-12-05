import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config as loadDotenv } from 'dotenv'

// Loads the repo-root .env for local use only. Nothing here prints the token,
// the webhook secret or the Mini App URL's query string.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
loadDotenv({ path: path.join(root, '.env'), quiet: true })

const token = process.env.TELEGRAM_BOT_TOKEN?.trim()
const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim()
const miniAppUrl = process.env.MINI_APP_URL?.trim().replace(/\/+$/, '')

if (!token) {
  console.log('TELEGRAM_BOT_TOKEN is not set; nothing to do.')
  process.exit(0)
}
if (!secret) {
  console.log('TELEGRAM_WEBHOOK_SECRET is not set; nothing to do.')
  process.exit(0)
}
if (!miniAppUrl || !/^https:\/\//i.test(miniAppUrl)) {
  console.log('MINI_APP_URL must be an https URL; nothing to do.')
  process.exit(0)
}

const api = `https://api.telegram.org/bot${token}`

interface BotApiResult {
  ok?: boolean
  description?: string
}

async function call(method: string, body: Record<string, unknown>): Promise<boolean> {
  try {
    const response = await fetch(`${api}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    const parsed = (await response.json().catch(() => null)) as BotApiResult | null
    if (!response.ok || !parsed?.ok) {
      console.log(`${method}: failed (${response.status})`)
      return false
    }
    console.log(`${method}: ok`)
    return true
  } catch {
    console.log(`${method}: failed (network)`)
    return false
  }
}

const profileRaw = await readFile(path.join(root, 'config', 'bot-profile.json'), 'utf8')
const profile = JSON.parse(profileRaw) as {
  description?: unknown
  short_description?: unknown
}

let ok = true

ok =
  (await call('setWebhook', {
    url: `${miniAppUrl}/telegram/webhook`,
    secret_token: secret,
    allowed_updates: ['message', 'callback_query'],
    drop_pending_updates: false,
  })) && ok

if (typeof profile.description === 'string' && profile.description.trim() !== '') {
  ok =
    (await call('setMyDescription', {
      description: profile.description,
    })) && ok
}

if (
  typeof profile.short_description === 'string' &&
  profile.short_description.trim() !== ''
) {
  ok =
    (await call('setMyShortDescription', {
      short_description: profile.short_description,
    })) && ok
}

ok =
  (await call('setChatMenuButton', {
    menu_button: {
      type: 'web_app',
      text: 'Open',
      web_app: { url: miniAppUrl },
    },
  })) && ok

process.exit(ok ? 0 : 1)
