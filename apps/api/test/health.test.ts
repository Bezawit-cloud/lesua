import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { createAiAdapter } from '../src/ai/index.js'

describe('health', () => {
  it('returns 200 without leaking config', async () => {
    const app = createApp({ webDist: '/nonexistent' })
    const response = await app.request('/health')
    expect(response.status).toBe(200)

    const body = (await response.json()) as Record<string, unknown>
    expect(body.status).toBe('ok')
    expect(['up', 'down']).toContain(body.db)
    expect(body.ai).toBe('mock')
    expect(body.liveAi).toBe(false)
    expect(JSON.stringify(body)).not.toContain('DATABASE_URL')
  })
})

describe('ai adapter selection', () => {
  const key = 'sk-test-key-not-a-real-secret'

  it('defaults to the mock', () => {
    expect(createAiAdapter({ provider: 'mock', liveAi: false, apiKey: '' }).provider).toBe('mock')
    expect(createAiAdapter().provider).toBe('mock')
  })

  it('keeps the mock when LIVE_AI is false even with a key', () => {
    const ai = createAiAdapter({ provider: 'addis', liveAi: false, apiKey: key })
    expect(ai.provider).toBe('mock')
  })

  it('keeps the mock when the key is empty even with LIVE_AI=true', () => {
    const ai = createAiAdapter({ provider: 'addis', liveAi: true, apiKey: '' })
    expect(ai.provider).toBe('mock')
  })

  it('keeps the mock when AI_PROVIDER=mock even with a key and LIVE_AI=true', () => {
    const ai = createAiAdapter({ provider: 'mock', liveAi: true, apiKey: key })
    expect(ai.provider).toBe('mock')
  })

  it('selects live only with addis/live provider, LIVE_AI=true and a key', () => {
    expect(createAiAdapter({ provider: 'addis', liveAi: true, apiKey: key }).provider).toBe('live')
    expect(createAiAdapter({ provider: 'live', liveAi: true, apiKey: key }).provider).toBe('live')
  })

  it('rejects an unknown provider name', () => {
    expect(() => createAiAdapter({ provider: 'other', liveAi: false, apiKey: '' })).toThrow(
      /Unsupported AI_PROVIDER/,
    )
  })

  it('reports the adapter through /api/ai/status without the key', async () => {
    const ai = createAiAdapter({ provider: 'addis', liveAi: true, apiKey: key })
    const app = createApp({ webDist: '/nonexistent', ai })
    const response = await app.request('/api/ai/status')
    expect(response.status).toBe(200)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.provider).toBe('live')
    expect(body.live).toBe(true)
    expect(body.mock).toBe(false)
    expect(JSON.stringify(body)).not.toContain(key)
  })
})

describe('ai adapter', () => {
  it('returns canned Amharic chat and STT without a live call', async () => {
    const ai = createAiAdapter({ provider: 'mock' })
    const chat = await ai.chat({
      messages: [{ role: 'user', content: 'hello' }],
      language: 'am',
    })
    expect(chat.mock).toBe(true)
    expect(chat.language).toBe('am')
    expect(chat.text.length).toBeGreaterThan(0)

    const stt = await ai.transcribe({ audio: new Uint8Array([0]), language: 'am' })
    expect(stt.mock).toBe(true)
    expect(stt.text.length).toBeGreaterThan(0)

    const tts = await ai.speak({ text: 'test', language: 'am' })
    expect(tts.mock).toBe(true)
    expect(tts.audioBase64).toBeNull()
  })
})
