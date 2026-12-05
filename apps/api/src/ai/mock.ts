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

const canned: Record<Language, { chat: string; stt: string }> = {
  am: {
    chat: 'ይህ የአካባቢ ልማት ምላሽ ነው። የእውቀት መረጃ ገና አልተገናኘም።',
    stt: 'የሙከራ ድምጽ ጽሑፍ',
  },
  en: {
    chat: 'This is a mock response for local development. No knowledge base is connected yet.',
    stt: 'Mock transcription.',
  },
  om: {
    chat: 'This is a mock response for local development. No knowledge base is connected yet.',
    stt: 'Mock transcription.',
  },
  ti: {
    chat: 'This is a mock response for local development. No knowledge base is connected yet.',
    stt: 'Mock transcription.',
  },
}

function languageOrAmharic(language?: Language): Language {
  return language ?? 'am'
}

/**
 * The default adapter. It never makes a network call, never stores input and
 * never logs message text or audio bytes.
 */
export function createMockAiAdapter(): AiAdapter {
  return {
    provider: 'mock',

    async chat(input: ChatInput): Promise<ChatOutput> {
      const language = languageOrAmharic(input.language)
      // In mock mode there is no model. When Ask Lesua supplies retrieved
      // entries, return the first reviewed/draft body so the demo stays
      // grounded instead of showing an unrelated canned line.
      const grounded = input.knowledge?.find((entry) => entry.body.trim() !== '')
      if (grounded) {
        return { text: grounded.body, language, mock: true }
      }
      // Otherwise return a fixed line. Message content is never logged or stored.
      void input.messages.length
      return { text: canned[language].chat, language, mock: true }
    },

    async transcribe(input: SttInput): Promise<SttOutput> {
      const language = languageOrAmharic(input.language)
      // The mock ignores the bytes and returns a fixed line.
      void input.audio.byteLength
      return { text: canned[language].stt, language, mock: true }
    },

    async speak(input: TtsInput): Promise<TtsOutput> {
      const language = languageOrAmharic(input.language)
      void input.text.length
      return {
        language,
        mimeType: 'audio/mpeg',
        audioBase64: null,
        mock: true,
      }
    },
  }
}
