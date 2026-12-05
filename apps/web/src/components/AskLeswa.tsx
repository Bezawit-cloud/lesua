import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { CrisisCard } from './CrisisCard'
import { MicIcon, SparkIcon, StopIcon } from './Icons'
import { Button, Card, ScreenHeader } from './ui'
import { ListenButton } from './ListenButton'
import type { Language } from '../i18n'
import {
  askAssistant,
  audioSupported,
  transcribeAudio,
  type AssistantAction,
  type AssistantReply,
} from '../lib/assistantApi'

interface AskLeswaProps {
  language: Language
  t: (key: string) => string
  onBack: () => void
  onOpenCrisis: () => void
  onOpenFindSupport: () => void
  onOpenReporting: () => void
}

interface Turn {
  id: string
  question: string
  reply: AssistantReply
}

type VoiceState =
  | 'idle'
  | 'requesting'
  | 'recording'
  | 'transcribing'
  | 'preview'
  | 'error'

interface ActiveRecording {
  recorder: MediaRecorder
  stream: MediaStream
  chunks: BlobPart[]
}

function preferredMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
  return candidates.find((type) => MediaRecorder.isTypeSupported(type))
}

/**
 * Ask Lesua's screen. It sends only the question and language. No topic tile,
 * report data, identity fields or names are sent, and no answer auto-plays.
 */
export function AskLeswa({
  language,
  t,
  onBack,
  onOpenCrisis,
  onOpenFindSupport,
  onOpenReporting,
}: AskLeswaProps) {
  const [question, setQuestion] = useState('')
  const [turns, setTurns] = useState<Turn[]>([])
  const [asking, setAsking] = useState(false)
  const [askError, setAskError] = useState(false)
  const [voiceState, setVoiceState] = useState<VoiceState>('idle')
  const [voiceErrorKey, setVoiceErrorKey] = useState('assistant.voiceError')
  const [transcript, setTranscript] = useState('')
  const [audioAvailable] = useState(audioSupported)

  const turnCounter = useRef(0)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const transcriptRef = useRef<HTMLTextAreaElement | null>(null)
  const recordingRef = useRef<ActiveRecording | null>(null)
  const mountedRef = useRef(true)
  const commonQuestionsRef = useRef<HTMLElement | null>(null)
  const lastTurnRef = useRef<HTMLElement | null>(null)
  const scrollToAnswerRef = useRef(false)

  const commonQuestions = [
    t('assistant.common.1'),
    t('assistant.common.2'),
    t('assistant.common.3'),
    t('assistant.common.4'),
  ]

  const askText = useCallback(
    async (raw: string) => {
      const text = raw.trim()
      if (text === '' || asking) return
      setAsking(true)
      setAskError(false)
      try {
        const reply = await askAssistant({ text, language })
        turnCounter.current += 1
        setTurns((previous) => [
          ...previous,
          { id: `turn-${turnCounter.current}`, question: text, reply },
        ])
        setQuestion('')
      } catch {
        // The question stays in the box so she can try again.
        setAskError(true)
      } finally {
        setAsking(false)
      }
    },
    [asking, language],
  )

  function askFromCard(text: string) {
    if (asking) return
    scrollToAnswerRef.current = true
    void askText(text)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void askText(question)
  }

  function chooseAction(action: AssistantAction) {
    if (action === 'emergency') {
      onOpenCrisis()
      return
    }
    if (action === 'find_support') {
      onOpenFindSupport()
      return
    }
    if (action === 'reporting') {
      onOpenReporting()
      return
    }
    setQuestion('')
    if (action === 'ask_another') {
      commonQuestionsRef.current?.scrollIntoView({ block: 'start' })
      return
    }
    inputRef.current?.focus()
  }

  function failVoice(key: string) {
    setVoiceErrorKey(key)
    setVoiceState('error')
  }

  function stopRecording() {
    const active = recordingRef.current
    if (!active) {
      setVoiceState('idle')
      return
    }
    if (active.recorder.state !== 'inactive') {
      active.recorder.stop()
    } else {
      active.stream.getTracks().forEach((track) => track.stop())
      recordingRef.current = null
      failVoice('assistant.voiceError')
    }
  }

  async function startRecording() {
    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      failVoice('assistant.voiceNeedsSecure')
      return
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      failVoice('assistant.voiceUnsupported')
      return
    }

    setVoiceState('requesting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      const mimeType = preferredMimeType()
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      const active: ActiveRecording = { recorder, stream, chunks: [] }
      recordingRef.current = active

      recorder.addEventListener('dataavailable', (event) => {
        if (event.data.size > 0) active.chunks.push(event.data)
      })
      recorder.addEventListener('stop', () => {
        stream.getTracks().forEach((track) => track.stop())
        recordingRef.current = null
        if (!mountedRef.current) return
        const blob = new Blob(active.chunks, {
          type: recorder.mimeType || mimeType || 'audio/webm',
        })
        if (blob.size === 0) {
          failVoice('assistant.voiceEmpty')
          return
        }
        setVoiceState('transcribing')
        transcribeAudio(blob, language)
          .then((text) => {
            if (!mountedRef.current) return
            const next = text.trim()
            if (next === '') throw new Error('empty transcription')
            setTranscript(next)
            setVoiceState('preview')
          })
          .catch(() => {
            if (mountedRef.current) failVoice('assistant.voiceSttFailed')
          })
      })

      recorder.start()
      setVoiceState('recording')
    } catch (error) {
      const name = error instanceof Error ? error.name : ''
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        failVoice('assistant.voicePermissionDenied')
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        failVoice('assistant.voiceUnsupported')
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        failVoice('assistant.voiceBusy')
      } else {
        failVoice('assistant.voiceError')
      }
    }
  }

  function typeInstead() {
    setVoiceState('idle')
    setTranscript('')
    inputRef.current?.focus()
  }

  async function sendTranscript() {
    const text = transcript.trim()
    if (text === '' || asking) return
    await askText(text)
    setTranscript('')
    setVoiceState('idle')
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      const active = recordingRef.current
      if (!active) return
      active.recorder.onstop = null
      if (active.recorder.state !== 'inactive') active.recorder.stop()
      active.stream.getTracks().forEach((track) => track.stop())
      recordingRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!scrollToAnswerRef.current || turns.length === 0) return
    scrollToAnswerRef.current = false
    lastTurnRef.current?.scrollIntoView({ block: 'start' })
  }, [turns.length])

  const voiceBusy = voiceState === 'requesting' || voiceState === 'transcribing'
  const insecureVoiceContext =
    typeof window !== 'undefined' && window.isSecureContext === false

  return (
    <section data-testid="assistant" className="space-y-4 pb-8">
      <ScreenHeader
        onBack={onBack}
        backLabel={t('assistant.backToHome')}
        backTestId="assistant-back"
        title={t('assistant.title')}
      />

      <p
        data-testid="assistant-invitation"
        className="text-body-md leading-relaxed text-secondary-text"
      >
        {t('assistant.invitation')}
      </p>

      <Card tone="peach" className="space-y-3">
        <p className="font-title text-title-md text-on-surface">{t('assistant.askByVoice')}</p>
        <p className="text-label-md leading-relaxed text-on-surface">{t('assistant.micReason')}</p>

        {insecureVoiceContext && (
          <p
            data-testid="assistant-voice-notice"
            className="rounded-lg border border-outline bg-surface-card px-3 py-2 text-label-md leading-relaxed text-on-surface"
          >
            {t('assistant.voiceInsecureNotice')}
          </p>
        )}

        {voiceState === 'idle' && (
          <Button
            full
            onClick={() => void startRecording()}
            disabled={asking}
            data-testid="assistant-voice"
            icon={<MicIcon className="h-5 w-5" />}
          >
            {t('assistant.askByVoice')}
          </Button>
        )}

        {voiceState === 'requesting' && (
          <p role="status" className="rounded-lg border border-outline bg-surface-card px-3 py-2 text-label-md">
            {t('assistant.micWaiting')}
          </p>
        )}

        {voiceState === 'recording' && (
          <div className="rounded-md border border-outline bg-surface-card p-3">
            <p role="status" className="flex items-center gap-2 font-label text-label-md text-on-surface">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-tint" />
              {t('assistant.listening')}
            </p>
            <Button
              full
              variant="secondary"
              onClick={stopRecording}
              data-testid="assistant-stop"
              className="mt-2"
              icon={<StopIcon className="h-4 w-4" />}
            >
              {t('assistant.stop')}
            </Button>
          </div>
        )}

        {voiceState === 'transcribing' && (
          <p role="status" className="rounded-lg border border-outline bg-surface-card px-3 py-2 text-label-md">
            {t('assistant.transcribing')}
          </p>
        )}

        {voiceState === 'preview' && (
          <div className="rounded-md border border-outline bg-surface-card p-3">
            <label htmlFor="assistant-transcript" className="font-label text-label-lg text-on-surface">
              {t('assistant.transcriptTitle')}
            </label>
            <p className="mt-1 text-label-md text-secondary-text">{t('assistant.transcriptHint')}</p>
            <textarea
              id="assistant-transcript"
              ref={transcriptRef}
              data-testid="assistant-transcript"
              value={transcript}
              onChange={(event) => setTranscript(event.target.value)}
              rows={3}
              className="mt-2 w-full rounded-md border border-outline bg-surface p-3 text-body-md text-on-surface"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() => transcriptRef.current?.focus()}
                className="px-4 py-2"
              >
                {t('assistant.edit')}
              </Button>
              <Button
                onClick={() => void sendTranscript()}
                disabled={asking || transcript.trim() === ''}
                data-testid="assistant-send-transcript"
                className="px-4 py-2"
              >
                {t('assistant.sendTranscript')}
              </Button>
            </div>
          </div>
        )}

        {voiceState === 'error' && (
          <div className="rounded-md border border-outline bg-surface-card p-3">
            <p role="alert" className="text-body-md leading-relaxed text-on-surface">
              {t(voiceErrorKey)}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() => void startRecording()}
                data-testid="assistant-voice-retry"
                className="px-4 py-2"
              >
                {t('assistant.retry')}
              </Button>
              <Button onClick={typeInstead} data-testid="assistant-type-instead" className="px-4 py-2">
                {t('assistant.typeInstead')}
              </Button>
            </div>
          </div>
        )}

        {voiceBusy && <span className="sr-only">{t('assistant.micWaiting')}</span>}
      </Card>

      <form onSubmit={handleSubmit}>
        <Card tone="white" className="space-y-3">
          <label htmlFor="assistant-input" className="font-title text-title-md text-on-surface">
            {t('assistant.typeQuestion')}
          </label>
          <textarea
            id="assistant-input"
            ref={inputRef}
            data-testid="assistant-input"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            rows={4}
            placeholder={t('assistant.placeholder')}
            className="w-full rounded-md border border-outline bg-surface p-3 text-body-md text-on-surface placeholder:text-secondary-text"
          />
          <Button
            full
            type="submit"
            disabled={asking || question.trim() === ''}
            data-testid="assistant-send"
            icon={<SparkIcon className="h-5 w-5" />}
          >
            {asking ? t('assistant.thinking') : t('assistant.send')}
          </Button>
        </Card>
      </form>

      <section
        ref={commonQuestionsRef}
        data-testid="assistant-common-questions"
        className="space-y-2"
        aria-label={t('assistant.common.title')}
      >
        <h2 className="font-label text-label-lg text-on-surface">{t('assistant.common.title')}</h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {commonQuestions.map((commonQuestion, index) => (
            <button
              key={commonQuestion}
              type="button"
              onClick={() => askFromCard(commonQuestion)}
              disabled={asking}
              data-testid={`assistant-common-${index + 1}`}
              className="min-h-[64px] rounded-lg border border-outline bg-surface-card p-4 text-left font-label text-label-lg leading-relaxed whitespace-normal break-words text-on-surface transition-colors hover:bg-surface-peach disabled:opacity-60"
            >
              {commonQuestion}
            </button>
          ))}
        </div>
      </section>

      {askError && (
        <div role="alert" data-testid="assistant-error">
          <Card tone="rose" className="space-y-2">
            <p className="text-body-md text-on-surface">{t('assistant.answerError')}</p>
            <Button variant="secondary" onClick={() => void askText(question)} className="px-4 py-2">
              {t('assistant.tryAgain')}
            </Button>
          </Card>
        </div>
      )}

      <div className="space-y-4">
        {turns.map((turn, index) => (
          <article
            key={turn.id}
            ref={index === turns.length - 1 ? lastTurnRef : undefined}
            data-testid="assistant-turn"
          >
            <Card tone="white" className="space-y-3">
              <div>
                <p className="font-label text-label-md text-secondary-text">{t('assistant.youAsked')}</p>
                <p className="mt-1 text-body-md text-on-surface">{turn.question}</p>
              </div>

              <div data-testid="assistant-answer" className="space-y-2 border-t border-outline pt-3">
                <p className="font-title text-title-md text-on-surface">{t('assistant.answerTitle')}</p>
                <p
                  data-testid="assistant-answer-text"
                  className="whitespace-pre-line text-body-md leading-relaxed text-on-surface"
                >
                  {turn.reply.answer}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  {audioAvailable ? (
                    <span className="flex flex-col items-start gap-1">
                      <ListenButton
                        text={turn.reply.answer}
                        language={language}
                        label={t('common.listen')}
                        loadingLabel={t('common.loading')}
                        stopLabel={t('assistant.stop')}
                        fallbackLabel={t('common.audioUnavailable')}
                        testId="assistant-listen"
                        fallbackTestId="assistant-audio-unavailable"
                        variant="sage"
                        className="px-4 py-2"
                      />
                      <p className="text-label-md leading-relaxed text-secondary-text">
                        {t('assistant.listenHint')}
                      </p>
                    </span>
                  ) : (
                    <span
                      data-testid="assistant-audio-pending"
                      className="rounded-md bg-surface px-3 py-2 text-label-md text-secondary-text"
                    >
                      {t('assistant.audioPending')}
                    </span>
                  )}
                </div>

                {turn.reply.crisis && (
                  <div className="space-y-2 pt-2">
                    <p data-testid="assistant-crisis-note" className="text-body-md font-medium text-on-surface">
                      {t('assistant.crisisNote')}
                    </p>
                    <CrisisCard language={language} onBack={onBack} t={t} />
                  </div>
                )}

                {turn.reply.actions.length > 0 && (
                  <div data-testid="assistant-actions" className="flex flex-wrap gap-2">
                    {turn.reply.actions.slice(0, 2).map((action) => (
                      <Button
                        key={action}
                        onClick={() => chooseAction(action)}
                        data-testid={`assistant-action-${action}`}
                        className="px-4 py-2"
                      >
                        {t(`assistant.action.${action}`)}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </article>
        ))}
      </div>

      <p
        data-testid="assistant-disclaimer"
        className="rounded-lg border border-outline bg-surface-card px-4 py-3 text-body-md leading-relaxed text-secondary-text"
      >
        {t('assistant.disclaimer')}
      </p>
    </section>
  )
}
