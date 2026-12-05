import { config } from '../config.js'
import { createLiveAddis, type FetchLike } from './live.js'
import { createMockAiAdapter } from './mock.js'
import type { AiAdapter } from './types.js'

export interface AiSelectionOptions {
  provider?: string
  liveAi?: boolean
  apiKey?: string
  baseUrl?: string
  fetchImpl?: FetchLike
}

/**
 * Selection rules:
 * - LIVE_AI=false (the default) always returns the mock, even with a key.
 * - An empty ADDIS_API_KEY always returns the mock.
 * - Live is used only when AI_PROVIDER=addis|live AND LIVE_AI=true AND a key
 *   is set. AI_PROVIDER=mock keeps the mock even when the other two are set.
 */
export function createAiAdapter(options: AiSelectionOptions = {}): AiAdapter {
  const provider = (options.provider ?? config.aiProvider).trim().toLowerCase()
  const liveAi = options.liveAi ?? config.liveAi
  const apiKey = options.apiKey ?? config.addisApiKey
  const baseUrl = options.baseUrl ?? config.addisBaseUrl

  if (provider !== 'mock' && provider !== 'addis' && provider !== 'live') {
    throw new Error(`Unsupported AI_PROVIDER "${provider}". Use "mock", "addis" or "live".`)
  }

  const wantsLive = provider === 'addis' || provider === 'live'
  if (wantsLive && liveAi && apiKey.trim() !== '') {
    return createLiveAddis({ apiKey, baseUrl, fetchImpl: options.fetchImpl })
  }

  return createMockAiAdapter()
}

export function aiMode(options: AiSelectionOptions = {}): 'mock' | 'live' {
  return createAiAdapter(options).provider
}

export type { AiAdapter } from './types.js'
export type { FetchLike } from './live.js'
