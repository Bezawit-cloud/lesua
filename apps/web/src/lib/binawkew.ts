import type { Language } from '../i18n'
import { ApiError } from './reportApi'
import { currentCardId } from './binawkewRotation'

export interface BinawkewCard {
  id: string
  kind: string
  title: string
  card_text: string
  detail_text: string
  motivation: string
  content_warning: boolean
  card_label: string | null
  review_status: string
  position: number
  source_url: string | null
  source_note: string | null
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(path, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
  })
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }
  if (!response.ok) {
    throw new ApiError(
      response.status,
      typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : null,
    )
  }
  return body as T
}

export async function fetchCurrentBinawkew(language: Language): Promise<BinawkewCard | null> {
  const body = await getJson<{ card?: BinawkewCard | null }>(
    `/cards/current?lang=${encodeURIComponent(language)}`,
  )
  return body.card ?? null
}

export function rotationDisabled(): boolean {
  return import.meta.env.VITE_BINAWKEW_ROTATION === 'off'
}

export function overrideIdFromSearch(search: string, demoFull: boolean): string | null {
  if (!demoFull) return null
  const id = new URLSearchParams(search).get('card')
  return id && id.trim() !== '' ? id.trim() : null
}

export interface ResolvedCard {
  card: BinawkewCard | null
  slotIndex: number
}

/**
 * Resolve the card for this 3-hour Addis slot. Deterministic for every user:
 * the pool order decides which card a slot shows.
 */
export async function resolveBinawkewCard(
  language: Language,
  options: { now?: Date; rotationOff?: boolean; overrideId?: string | null } = {},
): Promise<BinawkewCard | null> {
  const cards = await fetchBinawkewCards(language)
  const id = currentCardId(cards, options)
  return cards.find((card) => card.id === id) ?? null
}

export async function fetchBinawkewCards(language: Language): Promise<BinawkewCard[]> {
  const body = await getJson<{ cards?: BinawkewCard[] }>(
    `/cards?lang=${encodeURIComponent(language)}`,
  )
  return Array.isArray(body.cards) ? body.cards : []
}
