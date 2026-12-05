import { randomUUID } from 'node:crypto'
import type {
  AiAdapter,
  ChatInput,
  ChatOutput,
  Language,
  SttInput,
  SttOutput,
  TtsInput,
  TtsOutput,
} from './types.js'

export interface FetchResponseLike {
  ok: boolean
  status: number
  json(): Promise<unknown>
  arrayBuffer(): Promise<ArrayBuffer>
}

export type FetchLike = (
  input: string,
  init?: {
    method?: string
    headers?: Record<string, string>
    body?: string | FormData
  },
) => Promise<FetchResponseLike>

export interface LiveAddisOptions {
  apiKey: string
  baseUrl: string
  fetchImpl?: FetchLike
}

const CHAT_LANGUAGES = new Set<Language>(['am', 'om', 'ti'])
const STT_LANGUAGES = new Set<Language>(['am', 'om', 'ti', 'en'])
const VOICES: Partial<Record<Language, string>> = {
  am: 'am-hamen',
  om: 'om-bikila',
  ti: 'ti-berhane',
}

function notConfigured(language: Language, capability: string): Error {
  return new Error(`${capability} is not configured for language "${language}"`)
}

/**
 * Build the single prompt sent to Addis. The documented chat endpoint takes a
 * prompt string, so the B8 system instructions and the retrieved knowledge are
 * composed into it. Without system/knowledge the prompt is the plain user text,
 * which keeps the existing chat behaviour unchanged.
 */
function composePrompt(input: ChatInput, userText: string): string {
  if (!input.system && !input.knowledge?.length) return userText

  const sections: string[] = []
  if (input.system?.trim()) sections.push(input.system.trim())
  if (input.knowledge?.length) {
    const entries = input.knowledge
      .map((entry) => `[${entry.id}] ${entry.title}\n${entry.body}`)
      .join('\n\n')
    sections.push(`KNOWLEDGE:\n${entries}`)
  }
  sections.push(`USER QUESTION:\n${userText}`)
  return sections.join('\n\n')
}

async function readJson(
  response: FetchResponseLike,
  label: string,
): Promise<Record<string, unknown>> {
  if (!response.ok) {
    // Status only. Never echo a response body that could contain request data.
    throw new Error(`Addis ${label} request failed with status ${response.status}`)
  }
  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new Error(`Addis ${label} returned invalid JSON`)
  }
  if (typeof body !== 'object' || body === null) {
    throw new Error(`Addis ${label} returned an unexpected response`)
  }
  return body as Record<string, unknown>
}

/**
 * Live Addis AI adapter.
 *
 * Only selected when LIVE_AI=true, ADDIS_API_KEY is non-empty and
 * AI_PROVIDER=addis|live. The key is sent in the x-api-key header and is never
 * logged, returned or embedded in an error message.
 *
 * Known limitation: the docs do not document the item shape for
 * conversation_history, so chat sends only the last user message as `prompt`.
 */
export function createLiveAddis(options: LiveAddisOptions): AiAdapter {
  if (!options.apiKey.trim()) {
    throw new Error('ADDIS_API_KEY is empty')
  }

  const baseUrl = options.baseUrl.replace(/\/+$/, '')
  const fetchImpl = options.fetchImpl ?? (globalThis.fetch as unknown as FetchLike)
  const apiKey = options.apiKey

  return {
    provider: 'live',

    async chat(input: ChatInput): Promise<ChatOutput> {
      const language = input.language ?? 'am'
      if (!CHAT_LANGUAGES.has(language)) {
        throw notConfigured(language, 'Live chat')
      }

      const lastUser = [...input.messages].reverse().find((message) => message.role === 'user')
      if (!lastUser) {
        throw new Error('Live chat needs a user message')
      }

      const response = await fetchImpl(`${baseUrl}/api/v1/chat_generate`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
        },
        body: JSON.stringify({
          prompt: composePrompt(input, lastUser.content),
          target_language: language,
          // Item shape is not documented, so no guessed history is sent.
          conversation_history: [],
        }),
      })

      const body = await readJson(response, 'chat')
      // The live endpoint wraps the documented response_text in data. Keep the
      // flat documented shape as a fallback if the API changes back.
      const data =
        typeof body.data === 'object' && body.data !== null
          ? (body.data as Record<string, unknown>)
          : body
      const text = data.response_text
      if (typeof text !== 'string' || text.trim() === '') {
        throw new Error('Addis chat response is missing response_text')
      }
      return { text, language, mock: false }
    },

    async transcribe(input: SttInput): Promise<SttOutput> {
      const language = input.language ?? 'am'
      if (!STT_LANGUAGES.has(language)) {
        throw notConfigured(language, 'Live speech-to-text')
      }
      if (input.audio.byteLength === 0) {
        throw new Error('Audio is empty')
      }

      const bytes = new Uint8Array(input.audio)
      const form = new FormData()
      form.append(
        'audio',
        new Blob([bytes.buffer as ArrayBuffer], {
          type: input.mimeType ?? 'application/octet-stream',
        }),
        input.filename ?? 'audio.wav',
      )

      // Addis transcribes English on its "turbo" backend and other
      // languages on "standard"; each backend rejects the other's set.
      const backend = language === 'en' ? 'turbo' : 'standard'
      const requestId = randomUUID()
      const url =
        `${baseUrl}/api/v1/scribe/transcribe` +
        `?backend=${backend}&language=${encodeURIComponent(language)}` +
        `&request_id=${encodeURIComponent(requestId)}`

      const response = await fetchImpl(url, {
        method: 'POST',
        headers: { 'x-api-key': apiKey },
        body: form,
      })

      const body = await readJson(response, 'speech-to-text')
      const data = body.data
      if (typeof data !== 'object' || data === null) {
        throw new Error('Addis speech-to-text response is missing data')
      }
      const text = (data as Record<string, unknown>).text
      if (typeof text !== 'string') {
        throw new Error('Addis speech-to-text response is missing data.text')
      }
      return { text, language, mock: false }
    },

    async speak(input: TtsInput): Promise<TtsOutput> {
      const language = input.language ?? 'am'
      const voiceId = VOICES[language]
      if (!voiceId) {
        // No English TTS voice is documented. Do not guess one.
        throw notConfigured(language, 'Live text-to-speech')
      }
      if (input.text.trim() === '') {
        throw new Error('Text is empty')
      }

      const response = await fetchImpl(`${baseUrl}/api/v1/voice/generations`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
        },
        body: JSON.stringify({
          text: input.text,
          voice_id: voiceId,
          language,
          output_format: 'mp3_44100',
          // Required by the live endpoint for paid generation, although the
          // docs mark it optional. A new value per generation avoids replay.
          client_request_id: randomUUID(),
        }),
      })

      const body = await readJson(response, 'text-to-speech')
      const data = body.data
      if (typeof data !== 'object' || data === null) {
        throw new Error('Addis text-to-speech response is missing data')
      }
      const audioUrl = (data as Record<string, unknown>).audio_url
      if (typeof audioUrl !== 'string' || audioUrl === '') {
        throw new Error('Addis text-to-speech response is missing data.audio_url')
      }

      // The signed audio URL is fetched without the API key.
      const audioResponse = await fetchImpl(audioUrl)
      if (!audioResponse.ok) {
        throw new Error(`Addis audio download failed with status ${audioResponse.status}`)
      }
      const audio = Buffer.from(await audioResponse.arrayBuffer())

      return {
        language,
        mimeType: 'audio/mpeg',
        audioBase64: audio.toString('base64'),
        mock: false,
      }
    },
  }
}
