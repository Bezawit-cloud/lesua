import { describe, expect, it, vi } from 'vitest'
import { createLiveAddis, type FetchLike, type FetchResponseLike } from '../src/ai/live.js'

const KEY = 'sk-live-test-key-do-not-print'
const BASE = 'https://api.example.test'

interface Call {
  url: string
  init?: Parameters<FetchLike>[1]
}

function jsonResponse(body: unknown, status = 200): FetchResponseLike {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    arrayBuffer: async () => new ArrayBuffer(0),
  }
}

function audioResponse(bytes: Uint8Array, status = 200): FetchResponseLike {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({}),
    arrayBuffer: async () => bytes.buffer as ArrayBuffer,
  }
}

function live(fetchImpl: FetchLike) {
  return createLiveAddis({ apiKey: KEY, baseUrl: BASE, fetchImpl })
}

describe('LiveAddis against a mocked HTTP layer', () => {
  it('sends chat as prompt + target_language with the key header', async () => {
    const calls: Call[] = []
    const fetchImpl: FetchLike = async (url, init) => {
      calls.push({ url, init })
      return jsonResponse({ status: 'success', data: { response_text: 'የተመለሰ መልስ' } })
    }

    const result = await live(fetchImpl).chat({
      messages: [{ role: 'user', content: 'ሰላም' }],
      language: 'am',
    })

    expect(result).toEqual({ text: 'የተመለሰ መልስ', language: 'am', mock: false })
    expect(calls).toHaveLength(1)
    expect(calls[0].url).toBe(`${BASE}/api/v1/chat_generate`)
    expect(calls[0].init?.method).toBe('POST')
    expect(calls[0].init?.headers?.['x-api-key']).toBe(KEY)
    const body = JSON.parse(calls[0].init?.body as string) as Record<string, unknown>
    expect(body.prompt).toBe('ሰላም')
    expect(body.target_language).toBe('am')
    expect(body.conversation_history).toEqual([])
  })

  it('accepts the flat documented response_text as a fallback', async () => {
    const fetchImpl: FetchLike = async () => jsonResponse({ response_text: 'flat' })
    const result = await live(fetchImpl).chat({
      messages: [{ role: 'user', content: 'ሰላም' }],
      language: 'am',
    })
    expect(result.text).toBe('flat')
  })

  it('uses only the last user message, not a guessed history shape', async () => {
    let sent: Record<string, unknown> = {}
    const fetchImpl: FetchLike = async (_url, init) => {
      sent = JSON.parse(init?.body as string) as Record<string, unknown>
      return jsonResponse({ data: { response_text: 'ok' } })
    }

    await live(fetchImpl).chat({
      messages: [
        { role: 'assistant', content: 'older' },
        { role: 'user', content: 'first' },
        { role: 'user', content: 'last' },
      ],
      language: 'om',
    })

    expect(sent.prompt).toBe('last')
    expect(sent.target_language).toBe('om')
  })

  it('refuses English chat because English answers use seeded entry bodies', async () => {
    const fetchImpl = vi.fn<FetchLike>()
    await expect(
      live(fetchImpl).chat({ messages: [{ role: 'user', content: 'hello' }], language: 'en' }),
    ).rejects.toThrow(/not configured/i)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('posts non-English STT as multipart with backend=standard', async () => {
    const calls: Call[] = []
    const fetchImpl: FetchLike = async (url, init) => {
      calls.push({ url, init })
      return jsonResponse({ data: { text: 'የተጻፈ ጽሑፍ' } })
    }

    const result = await live(fetchImpl).transcribe({
      audio: new Uint8Array([1, 2, 3]),
      language: 'ti',
      mimeType: 'audio/wav',
    })

    expect(result).toEqual({ text: 'የተጻፈ ጽሑፍ', language: 'ti', mock: false })
    expect(calls[0].url).toContain('/api/v1/scribe/transcribe')
    expect(calls[0].url).toContain('backend=standard')
    expect(calls[0].url).toContain('language=ti')
    expect(calls[0].url).toContain('request_id=')
    expect(calls[0].init?.headers?.['x-api-key']).toBe(KEY)
    expect(calls[0].init?.body).toBeInstanceOf(FormData)
    const form = calls[0].init?.body as FormData
    expect(form.get('audio')).toBeTruthy()
  })

  it('posts English STT with backend=turbo', async () => {
    const calls: Call[] = []
    const fetchImpl: FetchLike = async (url, init) => {
      calls.push({ url, init })
      return jsonResponse({ data: { text: 'hello' } })
    }

    await live(fetchImpl).transcribe({
      audio: new Uint8Array([1, 2, 3]),
      language: 'en',
      mimeType: 'audio/webm',
      filename: 'audio.webm',
    })

    expect(calls[0].url).toContain('backend=turbo')
    expect(calls[0].url).toContain('language=en')
    const form = calls[0].init?.body as FormData
    expect((form.get('audio') as File).name).toBe('audio.webm')
  })

  it('generates TTS with the documented voice and fetches the signed audio URL', async () => {
    const calls: Call[] = []
    const fetchImpl: FetchLike = async (url, init) => {
      calls.push({ url, init })
      if (url.startsWith('https://audio.example.test/')) {
        return audioResponse(new Uint8Array([9, 8, 7]))
      }
      return jsonResponse({ data: { audio_url: 'https://audio.example.test/clip.mp3' } })
    }

    const result = await live(fetchImpl).speak({ text: 'ሰላም', language: 'am' })

    expect(result.mock).toBe(false)
    expect(result.mimeType).toBe('audio/mpeg')
    expect(Buffer.from(result.audioBase64 as string, 'base64')).toEqual(Buffer.from([9, 8, 7]))

    const generation = calls[0]
    expect(generation.url).toBe(`${BASE}/api/v1/voice/generations`)
    const body = JSON.parse(generation.init?.body as string) as Record<string, unknown>
    expect(body.voice_id).toBe('am-hamen')
    expect(body.language).toBe('am')
    expect(body.output_format).toBe('mp3_44100')
    expect(body.client_request_id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
    // The signed audio URL is fetched without the key.
    expect(calls[1].init?.headers?.['x-api-key']).toBeUndefined()
  })

  it('throws not configured for English TTS', async () => {
    const fetchImpl = vi.fn<FetchLike>()
    await expect(live(fetchImpl).speak({ text: 'hello', language: 'en' })).rejects.toThrow(
      /not configured/i,
    )
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('never includes the key in an error message', async () => {
    const fetchImpl: FetchLike = async () => jsonResponse({ error: 'boom' }, 500)
    const error = await live(fetchImpl)
      .chat({ messages: [{ role: 'user', content: 'x' }], language: 'am' })
      .catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).not.toContain(KEY)
    expect((error as Error).message).toContain('500')
  })
})
