import { Hono } from 'hono'
import { readJsonBody } from '../http.js'
import { constantTimeEqual } from '../report/crypto.js'
import { verifyTelegramInitData } from '../telegram/initdata.js'

export interface TelegramRouteDeps {
  botToken: string
  webhookSecret: string
  miniAppUrl: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function startKeyboard(miniAppUrl: string): Record<string, unknown> | undefined {
  if (!/^https:\/\//i.test(miniAppUrl)) return undefined
  return {
    inline_keyboard: [
      [{ text: 'Open', web_app: { url: miniAppUrl } }],
      [{ text: 'Not now', callback_data: 'not_now' }],
    ],
  }
}

async function sendStartReply(
  deps: TelegramRouteDeps,
  chatId: unknown,
): Promise<void> {
  if (typeof chatId !== 'number' && typeof chatId !== 'string') return

  const body: Record<string, unknown> = {
    chat_id: chatId,
    text: 'Tap Open to continue. You can also choose Not now.',
    disable_notification: true,
  }
  const keyboard = startKeyboard(deps.miniAppUrl)
  if (keyboard) body.reply_markup = keyboard

  try {
    await fetch(`https://api.telegram.org/bot${deps.botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    // Never log the token, the chat id or the upstream error.
  }
}

/**
 * Telegram front door and Mini App auth.
 *
 * Nothing here logs initData, user ids or the bot token. Responses contain no
 * secrets. The webhook only acts on /start; every other update is acknowledged.
 */
export function createTelegramRoutes(deps: TelegramRouteDeps): Hono {
  const routes = new Hono()

  routes.post('/auth/telegram', async (c) => {
    if (!deps.botToken) {
      return c.json(
        { error: 'telegram_not_configured', message: 'Telegram sign-in is not configured.' },
        503,
      )
    }

    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    if (!isRecord(json.body) || typeof json.body.initData !== 'string') {
      return c.json(
        { error: 'invalid_init_data', message: 'Send Telegram initData as text.' },
        400,
      )
    }

    const verified = verifyTelegramInitData(json.body.initData, deps.botToken)
    if (!verified) {
      return c.json(
        { error: 'invalid_init_data', message: 'Telegram sign-in could not be verified.' },
        401,
      )
    }

    return c.json({
      ok: true,
      user: {
        id: verified.user.id,
        ...(verified.user.first_name ? { first_name: verified.user.first_name } : {}),
        ...(verified.user.username ? { username: verified.user.username } : {}),
        ...(verified.user.language_code
          ? { language_code: verified.user.language_code }
          : {}),
      },
    })
  })

  routes.post('/telegram/webhook', async (c) => {
    if (!deps.botToken || !deps.webhookSecret) {
      return c.json(
        { error: 'telegram_not_configured', message: 'The webhook is not configured.' },
        503,
      )
    }

    const provided = c.req.header('x-telegram-bot-api-secret-token') ?? ''
    if (!constantTimeEqual(provided, deps.webhookSecret)) {
      return c.json({ error: 'unauthorized' }, 401)
    }

    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    if (!isRecord(json.body)) return c.json({ ok: true })

    const message = json.body.message
    if (!isRecord(message) || !isRecord(message.chat)) return c.json({ ok: true })

    const text = typeof message.text === 'string' ? message.text.trim() : ''
    if (text === '/start' || text.startsWith('/start ')) {
      await sendStartReply(deps, message.chat.id)
    }

    return c.json({ ok: true })
  })

  return routes
}
