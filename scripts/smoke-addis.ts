/**
 * Synthetic-only live smoke test for Addis AI.
 *
 * It never prints a key, response text or transcript. Run it only when a key
 * exists and you deliberately want to spend a few credits.
 */
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createLiveAddis } from '../apps/api/src/ai/live.js'
import { config } from '../apps/api/src/config.js'
import type { Language } from '../apps/api/src/ai/types.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

if (config.addisApiKey.trim() === '') {
  console.log('No ADDIS_API_KEY set, skipping live smoke test')
  process.exit(0)
}

const ai = createLiveAddis({
  apiKey: config.addisApiKey,
  baseUrl: config.addisBaseUrl,
})

const questions: Record<'am' | 'om' | 'ti', string> = {
  am: 'ሰላም፣ እንዴት ነሽ?',
  om: 'Akkam, akkam jirtu?',
  ti: 'ሰላም፣ ከመይ ኣለኺ?',
}

const sentences: Record<'am' | 'om' | 'ti', string> = {
  am: 'ይህ የድምጽ ሙከራ ነው።',
  om: 'Kun qormaata sagalee ti.',
  ti: 'እዚ ናይ ድምጺ ፈተና እዩ።',
}

const languages: Array<'am' | 'om' | 'ti'> = ['am', 'om', 'ti']
let failures = 0

async function timed(label: string, fn: () => Promise<void>): Promise<void> {
  const start = performance.now()
  try {
    await fn()
    console.log(`${label} ok ${Math.round(performance.now() - start)}ms`)
  } catch (error) {
    failures += 1
    // Error name only. Messages can contain upstream detail.
    console.log(
      `${label} fail ${Math.round(performance.now() - start)}ms (${error instanceof Error ? error.name : 'error'})`,
    )
  }
}

for (const language of languages) {
  await timed(`chat ${language}`, async () => {
    await ai.chat({
      messages: [{ role: 'user', content: questions[language] }],
      language: language as Language,
    })
  })
}

for (const language of languages) {
  await timed(`tts ${language}`, async () => {
    await ai.speak({ text: sentences[language], language: language as Language })
  })
}

const sample = path.join(root, 'scripts', 'sample-am.wav')
if (existsSync(sample)) {
  await timed('stt am', async () => {
    const audio = await readFile(sample)
    await ai.transcribe({ audio: new Uint8Array(audio), language: 'am', filename: 'sample.wav' })
  })
} else {
  console.log('stt am skipped (scripts/sample-am.wav not found)')
}

process.exit(failures === 0 ? 0 : 1)
