import { createHash } from 'node:crypto'
import path from 'node:path'

/**
 * A stable cache key for a fixed string. The hash keeps filenames short and
 * means the text itself never appears in a filesystem path or a log line.
 */
export function audioCacheKey(language: string, text: string): string {
  return createHash('sha256').update(`${language}\n${text}`).digest('hex').slice(0, 32)
}

export function audioFileName(language: string, text: string): string {
  return `${audioCacheKey(language, text)}.mp3`
}

/** URL path served from the built web app, e.g. /audio/am/<hash>.mp3. */
export function preGeneratedAudioUrl(language: string, text: string): string {
  return `/audio/${language}/${audioFileName(language, text)}`
}

/** Absolute path under the built web app's public assets. */
export function preGeneratedAudioPath(webDist: string, language: string, text: string): string {
  return path.join(webDist, 'audio', language, audioFileName(language, text))
}

/** Source directory where pre-generation writes, before Vite copies it. */
export function preGeneratedAudioSourceDir(language: string): string {
  return path.join('apps', 'web', 'public', 'audio', language)
}
