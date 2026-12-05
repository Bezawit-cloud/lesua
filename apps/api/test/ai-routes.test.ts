import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { createApp } from '../src/app.js'
import { audioFileName } from '../src/ai/audio.js'
import { createMockAiAdapter } from '../src/ai/mock.js'

let tempDir: string
let logSpy: ReturnType<typeof vi.spyOn>

beforeAll(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), 'leswa-audio-test-'))
})

afterAll(async () => {
  await rm(tempDir, { recursive: true, force: true })
})

afterEach(() => {
  logSpy?.mockRestore()
})

function app(options: Parameters<typeof createApp>[0] = {}) {
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  return createApp({
    webDist: '/nonexistent',
    rateLimit: false,
    ai: createMockAiAdapter(),
    ...options,
  })
}

function formData(audio: Uint8Array, language = 'am'): FormData {
  const form = new FormData()
  form.append('audio', new Blob([audio.buffer as ArrayBuffer]), 'voice.wav')
  form.append('language', language)
  return form
}

describe('AI routes', () => {
  it('transcribes audio in mock mode without logging the audio or transcript', async () => {
    const instance = app()
    const response = await instance.request('/stt', { method: 'POST', body: formData(new Uint8Array([1, 2])) })
    expect(response.status).toBe(200)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.mock).toBe(true)
    expect(body.language).toBe('am')
    expect(typeof body.text).toBe('string')

    const lines = logSpy.mock.calls.map((args) => args.map(String).join(' '))
    expect(lines.some((line) => line.includes(body.text as string))).toBe(false)
    for (const line of lines) {
      expect(line).toMatch(/^POST \/stt 200 \d+ms$/)
    }
  })

  it('rejects missing audio and invalid languages', async () => {
    const instance = app()
    const missing = await instance.request('/stt', { method: 'POST', body: new FormData() })
    expect(missing.status).toBe(400)

    const invalid = await instance.request('/stt', {
      method: 'POST',
      body: formData(new Uint8Array([1]), 'xx'),
    })
    expect(invalid.status).toBe(400)
  })

  it('serves a pre-generated file before the adapter and never logs the text', async () => {
    const text = 'MARKER-TTS-TEXT-DO-NOT-LOG'
    const dir = path.join(tempDir, 'audio', 'am')
    await mkdir(dir, { recursive: true })
    await writeFile(path.join(dir, audioFileName('am', text)), Buffer.from([4, 5, 6]))

    const instance = app({ webDist: tempDir })
    const response = await instance.request('/tts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, language: 'am' }),
    })

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('audio/mpeg')
    expect(response.headers.get('x-leswa-audio')).toBe('pre-generated')
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([4, 5, 6]))

    const lines = logSpy.mock.calls.map((args) => args.map(String).join(' '))
    expect(lines.join('\n')).not.toContain(text)
    for (const line of lines) {
      expect(line).toMatch(/^POST \/tts 200 \d+ms$/)
    }
  })

  it('returns no audio in mock mode and logs only route, status and duration', async () => {
    const instance = app()
    const marker = 'MARKER-MOCK-TTS-NOT-LOGGED'
    const response = await instance.request('/tts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: marker, language: 'am' }),
    })

    expect(response.status).toBe(503)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.audio_base64).toBeNull()
    expect(JSON.stringify(body)).not.toContain(marker)

    const lines = logSpy.mock.calls.map((args) => args.map(String).join(' '))
    expect(lines.join('\n')).not.toContain(marker)
    for (const line of lines) {
      expect(line).toMatch(/^POST \/tts 503 \d+ms$/)
    }
  })

  it('rate limits /stt and /tts independently', async () => {
    const instance = app({ rateLimit: { limit: 1, windowMs: 60_000 } })

    const first = await instance.request('/stt', {
      method: 'POST',
      body: formData(new Uint8Array([1])),
    })
    const second = await instance.request('/stt', {
      method: 'POST',
      body: formData(new Uint8Array([1])),
    })
    expect(first.status).toBe(200)
    expect(second.status).toBe(429)

    const tts = await instance.request('/tts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'hello', language: 'am' }),
    })
    expect(tts.status).toBe(503)
  })
})
