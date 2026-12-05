import { useCallback, useEffect, useRef, useState } from 'react'
import type { Language } from '../i18n'
import { preGeneratedSpeech, requestSpeech } from './assistantApi'

export type ListenState = 'idle' | 'loading' | 'playing' | 'error'

type StopFn = () => void

/**
 * Only one audio may play at a time anywhere in the app. The current
 * playback registers its stop closure here; starting new audio or
 * unmounting always stops the previous one first.
 */
let stopCurrent: StopFn | null = null

function beginStopScope(stop: StopFn): () => void {
  stopCurrent?.()
  stopCurrent = stop
  return () => {
    if (stopCurrent === stop) stopCurrent = null
  }
}

export interface ListenHooks {
  onState: (state: Exclude<ListenState, 'idle' | 'error'>) => void
}

type PlayResult = 'ended' | 'stopped' | 'failed'

function playBlob(
  blob: Blob,
  hooks: ListenHooks,
): Promise<PlayResult> {
  if (typeof Audio === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return Promise.resolve('failed')
  }
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)
    let release: (() => void) | null = null
    const finish = (result: PlayResult) => {
      if (release) {
        release()
        release = null
      }
      URL.revokeObjectURL(url)
      resolve(result)
    }
    audio.onended = () => finish('ended')
    audio.onerror = () => finish('failed')
    release = beginStopScope(() => {
      try {
        audio.pause()
      } catch {
        // The element is already gone; nothing else to stop.
      }
      finish('stopped')
    })
    hooks.onState('playing')
    try {
      const played = audio.play()
      if (played && typeof played.catch === 'function') {
        played.catch(() => finish('failed'))
      }
    } catch {
      finish('failed')
    }
  })
}

function preferredVoice(language: Language): SpeechSynthesisVoice | null {
  const synth = window.speechSynthesis
  const want = language === 'am' ? 'am' : 'en'
  const voices = synth.getVoices()
  return voices.find((voice) => voice.lang.toLowerCase().startsWith(want)) ?? null
}

/** Waits briefly for voiceschanged so a slow WebView can still find a voice. */
function waitForVoice(language: Language): Promise<SpeechSynthesisVoice | null> {
  const synth = window.speechSynthesis
  const found = preferredVoice(language)
  if (found || synth.getVoices().length > 0) return Promise.resolve(found)
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      synth.removeEventListener('voiceschanged', onChange)
      resolve(preferredVoice(language))
    }, 1500)
    const onChange = () => {
      const voice = preferredVoice(language)
      if (voice) {
        clearTimeout(timer)
        synth.removeEventListener('voiceschanged', onChange)
        resolve(voice)
      }
    }
    synth.addEventListener('voiceschanged', onChange)
  })
}

function speakWithSynthesis(
  text: string,
  language: Language,
  hooks: ListenHooks,
): Promise<string | null> {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
    return Promise.resolve('speech synthesis is unavailable on this device')
  }
  return waitForVoice(language).then((voice) => {
    if (!voice) {
      return `no ${language} voice is installed on this device`
    }
    synth.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = language === 'am' ? 'am-ET' : 'en-US'
    utterance.voice = voice
    return new Promise<string | null>((resolve) => {
      let release: (() => void) | null = null
      const finish = (ok: boolean) => {
        if (release) {
          release()
          release = null
        }
        resolve(ok ? null : 'speech synthesis failed')
      }
      release = beginStopScope(() => {
        try {
          synth.cancel()
        } catch {
          // The engine is already gone.
        }
        // A user-initiated stop is a clean end, not an error.
        finish(true)
      })
      utterance.onend = () => finish(true)
      utterance.onerror = () => finish(false)
      hooks.onState('playing')
      synth.speak(utterance)
    })
  })
}

/**
 * The single audio chain used by every Listen button:
 * 1. a pre-generated file for this exact text and language,
 * 2. POST /tts when it returns audio,
 * 3. the browser speech synthesizer with a matching voice,
 * 4. otherwise a calm visible fallback message.
 * Returns null when the text played to the end, otherwise the reason.
 */
async function runChain(
  text: string,
  language: Language,
  hooks: ListenHooks,
): Promise<string | null> {
  const preGenerated = await preGeneratedSpeech(language, text)
  if (preGenerated) {
    const result = await playBlob(preGenerated, hooks)
    if (result !== 'failed') return null
  }

  const generated = await requestSpeech(language, text)
  if (generated && generated.type.startsWith('audio/')) {
    const result = await playBlob(generated, hooks)
    if (result !== 'failed') return null
  }

  return speakWithSynthesis(text, language, hooks)
}

export interface UseListen {
  state: ListenState
  start: (text: string, language: Language) => Promise<void>
  stop: () => void
}

/**
 * Shared Listen state. Playback starts only inside the click handler,
 * never on render. Navigation away, quick exit or unmount stops the audio.
 * The spoken text is never logged.
 */
export function useListen(): UseListen {
  const [state, setState] = useState<ListenState>('idle')
  const busyRef = useRef(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    const pageHide = () => stopCurrent?.()
    window.addEventListener('pagehide', pageHide)
    return () => {
      mountedRef.current = false
      window.removeEventListener('pagehide', pageHide)
      stopCurrent?.()
    }
  }, [])

  const stop = useCallback(() => {
    stopCurrent?.()
  }, [])

  const start = useCallback(async (text: string, language: Language) => {
    if (busyRef.current) return
    busyRef.current = true
    setState('loading')
    const fail = (reason: string) => {
      busyRef.current = false
      if (mountedRef.current) setState('error')
      // The reason only; never the spoken text.
      console.warn(`listen unavailable: ${reason}`)
    }
    try {
      const reason = await runChain(text, language, {
        onState: (next) => {
          if (mountedRef.current) setState(next)
        },
      })
      busyRef.current = false
      if (reason) fail(reason)
      else if (mountedRef.current) setState('idle')
    } catch (error) {
      fail(error instanceof Error ? error.message : 'unexpected failure')
    }
  }, [])

  return { state, start, stop }
}
