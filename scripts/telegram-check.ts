import { config as loadDotenv } from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
loadDotenv({ path: path.join(root, '.env'), quiet: true })

const token = process.env.TELEGRAM_BOT_TOKEN?.trim()

if (!token) {
  console.log('TELEGRAM_BOT_TOKEN is not set; nothing to check.')
  process.exit(0)
}

const api = `https://api.telegram.org/bot${token}`

async function get<T>(method: string): Promise<T | null> {
  try {
    const response = await fetch(`${api}/${method}`)
    if (!response.ok) {
      console.log(`${method}: failed (${response.status})`)
      return null
    }
    const parsed = (await response.json()) as { ok?: boolean; result?: T }
    if (!parsed.ok) {
      console.log(`${method}: failed`)
      return null
    }
    return parsed.result ?? null
  } catch {
    console.log(`${method}: failed (network)`)
    return null
  }
}

const me = await get<{ username?: string }>('getMe')
console.log(`bot username: ${me?.username ? `@${me.username}` : 'unavailable'}`)

const webhook = await get<{ url?: string }>('getWebhookInfo')
console.log(`webhook url: ${webhook?.url ? webhook.url : 'none'}`)
