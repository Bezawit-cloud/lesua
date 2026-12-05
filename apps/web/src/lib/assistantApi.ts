import type { Language } from '../i18n'
import { ApiError } from './reportApi'

export const ASSISTANT_TILES = [
  'understanding',
  'rights',
  'advice',
  'finding_help',
  'reporting',
  'supporting',
] as const

export type AssistantTile = (typeof ASSISTANT_TILES)[number]

export type AssistantAction =
  | 'find_support'
  | 'reporting'
  | 'emergency'
  | 'ask_another'

export interface AssistantCrisisNumber {
  id: string
  label: string
  number: string
  verified_on: string | null
}

export interface AssistantReply {
  answer: string
  language: Language
  entry_ids: string[]
  actions: AssistantAction[]
  draft: boolean
  fallback: boolean
  crisis: boolean
  emergency: boolean
  legal: boolean
  number: boolean
  mock: boolean
  crisis_numbers: AssistantCrisisNumber[]
}

export interface AskInput {
  text: string
  language: Language
  tile?: AssistantTile
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return null
  }
}

/** Ask the server. The request contains no report data and no identity fields. */
export async function askAssistant(input: AskInput): Promise<AssistantReply> {
  const response = await fetch('/assistant/message', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      text: input.text,
      language: input.language,
      ...(input.tile ? { tile: input.tile } : {}),
    }),
  })

  const body = await readJson(response)
  if (!response.ok) {
    throw new ApiError(
      response.status,
      typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : null,
    )
  }
  return body as AssistantReply
}

/** Send recorded audio for transcription. Nothing is stored server-side. */
export async function transcribeAudio(
  audio: Blob,
  language: Language,
): Promise<string> {
  const form = new FormData()
  form.set('audio', audio, 'audio.webm')
  form.set('language', language)

  const response = await fetch('/stt', {
    method: 'POST',
    credentials: 'same-origin',
    body: form,
  })
  const body = (await readJson(response)) as { text?: unknown } | null
  if (!response.ok || typeof body?.text !== 'string') {
    throw new ApiError(response.status, null)
  }
  return body.text
}

function canUseAudio(): boolean {
  return (
    typeof window !== 'undefined' &&
    (typeof window.Audio !== 'undefined' || 'speechSynthesis' in window)
  )
}

/** True when at least one audio path exists on this device. */
export function audioSupported(): boolean {
  return canUseAudio()
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * Pre-generated files are named by the same hash the server uses:
 * sha256(`${language}\n${text}`) truncated to 32 hex characters.
 */
export async function preGeneratedAudioUrl(
  language: Language,
  text: string,
): Promise<string | null> {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) return null
  try {
    const bytes = new TextEncoder().encode(`${language}\n${text}`)
    const digest = await subtle.digest('SHA-256', bytes)
    return `/audio/${language}/${toHex(digest).slice(0, 32)}.mp3`
  } catch {
    return null
  }
}

/** First audio attempt: a pre-generated MP3 served by the app. */
export async function preGeneratedSpeech(
  language: Language,
  text: string,
): Promise<Blob | null> {
  const url = await preGeneratedAudioUrl(language, text)
  if (!url) return null
  try {
    const response = await fetch(url, { credentials: 'same-origin' })
    if (!response.ok) return null
    const type = response.headers.get('content-type') ?? ''
    if (!type.startsWith('audio/')) return null
    return await response.blob()
  } catch {
    return null
  }
}

/** Second audio attempt: the /tts endpoint. Mock mode returns no audio. */
export async function requestSpeech(
  language: Language,
  text: string,
): Promise<Blob | null> {
  try {
    const response = await fetch('/tts', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, language }),
    })
    if (!response.ok) return null
    return await response.blob()
  } catch {
    return null
  }
}

/** Last audio attempt: the browser's own speech synthesizer. */
export function speakLocally(language: Language, text: string): boolean {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    return false
  }
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = language === 'am' ? 'am-ET' : 'en-US'
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
  return true
}

/** Play a blob and resolve true when it ended, false when it failed. */
export function playAudioBlob(blob: Blob): Promise<boolean> {
  if (typeof Audio === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return Promise.resolve(false)
  }
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)
    const finish = (ok: boolean) => {
      URL.revokeObjectURL(url)
      resolve(ok)
    }
    audio.onended = () => finish(true)
    audio.onerror = () => finish(false)
    audio.play().catch(() => finish(false))
  })
}
