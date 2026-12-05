import { Hono } from 'hono'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import {
  preGeneratedAudioPath,
  preGeneratedAudioUrl,
} from '../ai/audio.js'
import type { AiAdapter, Language } from '../ai/types.js'
import { AI_LANGUAGES } from '../ai/types.js'

const LANGUAGES = new Set<string>(AI_LANGUAGES)
const MAX_AUDIO_BYTES = 10 * 1024 * 1024
const MAX_TTS_CHARS = 1200

export interface AiRouteOptions {
  /** Built web directory. Pre-generated audio is served from <webDist>/audio. */
  webDist: string
}

function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && LANGUAGES.has(value)
}

/**
 * AI routes.
 *
 * The privacy rules are deliberate:
 * - The request logger records method, path and status only.
 * - Audio, transcripts, text and the API key are never logged here.
 * - STT audio is held in memory for the request and never written to disk.
 */
function audioExtension(mimeType: string): string {
  if (mimeType.includes('webm')) return '.webm'
  if (mimeType.includes('ogg')) return '.ogg'
  if (mimeType.includes('mp4') || mimeType.includes('m4a')) return '.m4a'
  if (mimeType.includes('wav')) return '.wav'
  if (mimeType.includes('mpeg') || mimeType.includes('mp3')) return '.mp3'
  return '.webm'
}

export function createAiRoutes(ai: AiAdapter, options: AiRouteOptions): Hono {
  const routes = new Hono()

  routes.get('/api/ai/status', (c) => {
    return c.json({
      provider: ai.provider,
      live: ai.provider === 'live',
      mock: ai.provider === 'mock',
      capabilities: ['chat', 'stt', 'tts'],
      languages: {
        chat: ['am', 'om', 'ti'],
        stt: ['am', 'om', 'ti', 'en'],
        tts: ai.provider === 'live' ? ['am', 'om', 'ti'] : ['am', 'om', 'ti', 'en'],
      },
    })
  })

  routes.post('/stt', async (c) => {
    let form: FormData
    try {
      form = await c.req.formData()
    } catch {
      return c.json(
        { error: 'invalid_audio', message: 'Send multipart form data with an audio file.' },
        400,
      )
    }

    const audio = form.get('audio')
    if (audio === null || typeof audio === 'string') {
      return c.json({ error: 'invalid_audio', message: 'An audio file is required.' }, 400)
    }

    const languageValue = form.get('language') ?? c.req.query('language') ?? 'am'
    if (!isLanguage(languageValue)) {
      return c.json(
        { error: 'invalid_language', message: 'Choose one of am, en, om or ti.' },
        400,
      )
    }

    if (audio.size === 0) {
      return c.json({ error: 'invalid_audio', message: 'The audio file is empty.' }, 400)
    }
    if (audio.size > MAX_AUDIO_BYTES) {
      return c.json({ error: 'audio_too_large', message: 'The audio file is too large.' }, 413)
    }

    try {
      const bytes = new Uint8Array(await audio.arrayBuffer())
      const result = await ai.transcribe({
        audio: bytes,
        language: languageValue,
        mimeType: audio.type || undefined,
        // Keep an extension that matches the recorded format: Addis can
        // reject uploads whose file name gives no format hint.
        filename: `audio${audioExtension(audio.type)}`,
      })
      return c.json({
        text: result.text,
        language: result.language,
        mock: result.mock,
      })
    } catch {
      // Errors can carry upstream detail. Return a generic message only.
      return c.json(
        { error: 'transcription_failed', message: 'The audio could not be transcribed.' },
        502,
      )
    }
  })

  routes.post('/tts', async (c) => {
    let body: Record<string, unknown>
    try {
      const parsed: unknown = await c.req.json()
      body =
        typeof parsed === 'object' && parsed !== null
          ? (parsed as Record<string, unknown>)
          : {}
    } catch {
      return c.json({ error: 'invalid_text', message: 'Send JSON with a text field.' }, 400)
    }

    const text = typeof body.text === 'string' ? body.text : ''
    if (text.trim() === '') {
      return c.json({ error: 'invalid_text', message: 'Text is required.' }, 400)
    }
    if (text.length > MAX_TTS_CHARS) {
      return c.json({ error: 'text_too_long', message: 'The text is too long.' }, 413)
    }

    const languageValue = body.language ?? c.req.query('language') ?? 'am'
    if (!isLanguage(languageValue)) {
      return c.json(
        { error: 'invalid_language', message: 'Choose one of am, en, om or ti.' },
        400,
      )
    }

    // Pre-generated audio is always served first, in mock and live mode.
    const cachedPath = preGeneratedAudioPath(options.webDist, languageValue, text)
    if (existsSync(cachedPath)) {
      const file = await readFile(cachedPath)
      return c.body(new Uint8Array(file), 200, {
        'content-type': 'audio/mpeg',
        'cache-control': 'public, max-age=86400',
        'x-leswa-audio': 'pre-generated',
      })
    }

    if (ai.provider === 'mock') {
      return c.json(
        {
          error: 'audio_not_available',
          message: 'Speech audio is not available in mock mode.',
          language: languageValue,
          mock: true,
          audio_base64: null,
        },
        503,
      )
    }

    try {
      const result = await ai.speak({ text, language: languageValue })
      if (!result.audioBase64) {
        return c.json({ error: 'audio_not_available' }, 503)
      }
      return c.body(new Uint8Array(Buffer.from(result.audioBase64, 'base64')), 200, {
        'content-type': result.mimeType,
        'cache-control': 'no-store',
        'x-leswa-audio': 'generated',
        'x-leswa-audio-url': preGeneratedAudioUrl(languageValue, text),
      })
    } catch {
      return c.json(
        { error: 'speech_failed', message: 'The answer could not be spoken.' },
        502,
      )
    }
  })

  return routes
}
