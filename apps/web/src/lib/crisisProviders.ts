import type { Language } from '../i18n'
import { fetchCrisisProviders, type Provider } from './reportApi'
import { KEYS, readJson, writeJson } from './storage'

export interface CrisisNumber {
  id: string
  label: string
  number: string
}

/**
 * Only providers flagged for the crisis card AND carrying a phone number from
 * the confirmed records can produce a number. The API applies the same filter;
 * this is a second guard so the card only ever shows the confirmed numbers.
 */
export function crisisNumbersFromProviders(providers: Provider[]): CrisisNumber[] {
  return providers
    .filter(
      (provider) =>
        provider.crisis_card === true &&
        typeof provider.phone === 'string' &&
        provider.phone.trim() !== '',
    )
    .map((provider) => ({
      id: provider.id,
      label: provider.name,
      number: (provider.phone as string).trim(),
    }))
}

export function readCachedCrisisProviders(): Provider[] {
  const value = readJson<unknown>(window.localStorage, KEYS.crisisProviders)
  return Array.isArray(value) ? (value as Provider[]) : []
}

export function writeCachedCrisisProviders(providers: Provider[]): void {
  writeJson(window.localStorage, KEYS.crisisProviders, providers)
}

/** The cache the service worker uses (apps/web/public/sw.js). */
const SW_CACHE = 'leswa-shell-v5'

/**
 * Network-first with the last successful response kept on this device, in both
 * localStorage and the service-worker cache. The page-side put matters: on the
 * very first load the worker is not controlling yet, so it would otherwise
 * never see the crisis numbers, and an offline reload would show none.
 */
export async function loadCrisisNumbers(language: Language): Promise<CrisisNumber[]> {
  const url = `/providers?crisis_card=1&lang=${encodeURIComponent(language)}`
  const response = await fetch(url, { credentials: 'same-origin' })
  if (!response.ok) throw new Error('crisis providers unavailable')
  try {
    if (typeof caches !== 'undefined') {
      const cache = await caches.open(SW_CACHE)
      await cache.put(url, response.clone())
    }
  } catch {
    // The shell cache is a bonus; localStorage still holds the numbers.
  }
  const providers = (await response.json()) as { providers?: Provider[] }
  const list = Array.isArray(providers.providers) ? providers.providers : []
  writeCachedCrisisProviders(list)
  return crisisNumbersFromProviders(list)
}
