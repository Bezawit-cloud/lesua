import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { useListen } from './useListen'

type Voice = { lang: string; name: string }

class FakeUtterance {
  text: string
  lang = ''
  voice: Voice | null = null
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(text: string) {
    this.text = text
  }
}

interface SynthStub {
  voices: Voice[]
  getVoices: () => Voice[]
  cancel: ReturnType<typeof vi.fn>
  speak: ReturnType<typeof vi.fn>
  addEventListener: (event: string, cb: (event?: unknown) => void) => void
  removeEventListener: (event: string, cb: (event?: unknown) => void) => void
  emitVoicesChanged: () => void
}

let synth: SynthStub
let utterances: FakeUtterance[]
const warnings: string[] = []

function installSynth(initialVoices: Voice[]) {
  const listeners = new Set<(event?: unknown) => void>()
  synth = {
    voices: initialVoices,
    getVoices: () => synth.voices,
    cancel: vi.fn(),
    speak: vi.fn((utterance: FakeUtterance) => {
      utterances.push(utterance)
    }),
    addEventListener: (event, cb) => {
      if (event === 'voiceschanged') listeners.add(cb)
    },
    removeEventListener: (event, cb) => {
      if (event === 'voiceschanged') listeners.delete(cb)
    },
    emitVoicesChanged: () => {
      for (const cb of listeners) cb()
    },
  }
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synth })
  Object.defineProperty(window, 'SpeechSynthesisUtterance', {
    configurable: true,
    value: FakeUtterance,
  })
}

function fakeFetch(handler: (url: string) => Response) {
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) =>
    handler(String(input)),
  ) as unknown as typeof fetch
}

const audioRefused = () => new Response(null, { status: 404 })
const ttsRefused = () => new Response(null, { status: 500 })

beforeEach(() => {
  utterances = []
  vi.spyOn(console, 'warn').mockImplementation((message: unknown) => {
    warnings.push(String(message))
  })
  fakeFetch(audioRefused)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  Reflect.deleteProperty(window, 'speechSynthesis')
  Reflect.deleteProperty(window, 'SpeechSynthesisUtterance')
})

/** Kick off start() without awaiting it: it resolves only when audio ends. */
function beginListen(result: { current: ReturnType<typeof useListen> }, text: string, language: 'am' | 'en') {
  let startPromise: Promise<void> | null = null
  act(() => {
    startPromise = result.current.start(text, language)
    startPromise.catch(() => {})
  })
  return () => {
    if (!startPromise) throw new Error('start was never called')
    return startPromise
  }
}

describe('the shared listen chain', () => {
  it('shows the calm fallback when voices are empty and /tts refuses', async () => {
    installSynth([])
    fakeFetch((url) => (url === '/tts' ? ttsRefused() : audioRefused()))

    const { result } = renderHook(() => useListen())
    await act(async () => {
      await result.current.start('ሙከራ', 'am')
    })

    await waitFor(() => expect(result.current.state).toBe('error'))
    // The reason is logged; the spoken text never is.
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('no am voice')
    expect(warnings[0]).not.toContain('ሙከራ')
    expect(synth.speak).not.toHaveBeenCalled()
  })

  it('waits for voiceschanged, then speaks with the Amharic voice', async () => {
    installSynth([])
    const { result } = renderHook(() => useListen())
    const awaitStart = beginListen(result, 'ሰላም', 'am')
    await waitFor(() => expect(result.current.state).toBe('loading'))

    // The voices list arrives late, exactly like a slow WebView.
    await act(async () => {
      synth.voices = [{ lang: 'am-ET', name: 'Amharic' }]
      synth.emitVoicesChanged()
    })
    await waitFor(() => expect(result.current.state).toBe('playing'))
    expect(synth.speak).toHaveBeenCalledTimes(1)
    const spoken = utterances[0]
    expect(spoken.lang).toBe('am-ET')
    expect(spoken.voice?.name).toBe('Amharic')

    await act(async () => {
      spoken.onend?.()
    })
    await waitFor(() => expect(result.current.state).toBe('idle'))
    await awaitStart()
  })

  it('falls back when the device has no Amharic voice at all', async () => {
    installSynth([{ lang: 'en-US', name: 'English' }])
    const { result } = renderHook(() => useListen())
    await act(async () => {
      await result.current.start('ሰላም', 'am')
    })

    await waitFor(() => expect(result.current.state).toBe('error'))
    expect(synth.speak).not.toHaveBeenCalled()
  })

  it('tries /tts before the synthesizer, and still reads aloud when /tts audio cannot play', async () => {
    installSynth([{ lang: 'am-ET', name: 'Amharic' }])
    fakeFetch((url) =>
      url === '/tts'
        ? new Response(new Blob(['audio-bytes'], { type: 'audio/mpeg' }), { status: 200 })
        : audioRefused(),
    )
    const { result } = renderHook(() => useListen())
    const awaitStart = beginListen(result, 'ሰላም', 'am')

    // jsdom cannot play Audio, so the chain continues to the synthesizer.
    await waitFor(() => expect(result.current.state).toBe('playing'))
    expect(synth.speak).toHaveBeenCalledTimes(1)

    await act(async () => {
      utterances[0].onend?.()
    })
    await waitFor(() => expect(result.current.state).toBe('idle'))
    await awaitStart()
  })

  it('stop cancels the synthesizer and returns to idle', async () => {
    installSynth([{ lang: 'am-ET', name: 'Amharic' }])
    const { result } = renderHook(() => useListen())
    const awaitStart = beginListen(result, 'ሰላም', 'am')
    await waitFor(() => expect(result.current.state).toBe('playing'))

    await act(async () => {
      result.current.stop()
    })
    await waitFor(() => expect(result.current.state).toBe('idle'))
    expect(synth.cancel).toHaveBeenCalled()
    await awaitStart()
  })
})
