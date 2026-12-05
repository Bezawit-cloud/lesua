export type Language = 'am' | 'en' | 'om' | 'ti'

export const AI_LANGUAGES: ReadonlyArray<Language> = ['am', 'en', 'om', 'ti']

export type ChatRole = 'user' | 'assistant'

export interface ChatMessage {
  role: ChatRole
  content: string
}

export interface ChatKnowledge {
  id: string
  title: string
  body: string
}

export interface ChatInput {
  messages: ChatMessage[]
  language?: Language
  /** Server-side instructions from B8. Never shown to the user as text. */
  system?: string
  /** Grounding entries. Live adapters append them to the prompt. */
  knowledge?: ChatKnowledge[]
}

export interface ChatOutput {
  text: string
  language: Language
  mock: boolean
}

export interface SttInput {
  audio: Uint8Array
  language?: Language
  mimeType?: string
  /** A neutral filename. The caller's original filename is never logged. */
  filename?: string
}

export interface SttOutput {
  text: string
  language: Language
  mock: boolean
}

export interface TtsInput {
  text: string
  language?: Language
}

export interface TtsOutput {
  language: Language
  mimeType: string
  // Null in the mock: no audio is generated and nothing is stored.
  audioBase64: string | null
  mock: boolean
}

export interface AiAdapter {
  readonly provider: 'mock' | 'live'
  chat(input: ChatInput): Promise<ChatOutput>
  transcribe(input: SttInput): Promise<SttOutput>
  speak(input: TtsInput): Promise<TtsOutput>
}
