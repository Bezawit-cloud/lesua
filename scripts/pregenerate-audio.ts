/**
 * Generate the fixed Amharic audio files that the app serves before any live
 * call. Live mode only: in mock mode this exits cleanly and writes nothing.
 *
 * The output goes to apps/web/public/audio/am/. Vite copies it into the build.
 * Fixed strings only, so nothing user-written is ever spoken or stored.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { audioFileName } from '../apps/api/src/ai/audio.js'
import { createAiAdapter } from '../apps/api/src/ai/index.js'
import { am } from '../apps/web/src/i18n/am.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const language = 'am'

function text(key: string): string {
  return am[key]?.value ?? ''
}

const fixedStrings = [
  {
    name: 'crisis card',
    text: [text('crisis.title'), text('crisis.noneTitle'), text('crisis.noneBody')]
      .filter(Boolean)
      .join('. '),
  },
  {
    name: 'three promises',
    text: [text('onboard.promise1'), text('onboard.promise2'), text('onboard.promise3')]
      .filter(Boolean)
      .join(' '),
  },
  {
    name: 'home greeting',
    text: [text('home.greeting'), text('home.welcome')].filter(Boolean).join(' '),
  },
]

const ai = createAiAdapter()
if (ai.provider !== 'live') {
  console.log(
    'pregenerate-audio: mock mode (set LIVE_AI=true, ADDIS_API_KEY and AI_PROVIDER=addis to generate), nothing written',
  )
  process.exit(0)
}

const outputDir = path.join(root, 'apps', 'web', 'public', 'audio', language)
await mkdir(outputDir, { recursive: true })

let written = 0
for (const item of fixedStrings) {
  if (!item.text.trim()) {
    console.error(`pregenerate-audio: ${item.name} string is empty, skipped`)
    continue
  }
  try {
    const result = await ai.speak({ text: item.text, language })
    if (!result.audioBase64) {
      console.error(`pregenerate-audio: ${item.name} returned no audio, skipped`)
      continue
    }
    const file = path.join(outputDir, audioFileName(language, item.text))
    await writeFile(file, Buffer.from(result.audioBase64, 'base64'))
    console.log(`pregenerate-audio: wrote ${item.name} (${path.basename(file)})`)
    written += 1
  } catch (error) {
    // Never print the text or the key.
    console.error(
      `pregenerate-audio: ${item.name} failed (${error instanceof Error ? error.name : 'error'})`,
    )
    process.exitCode = 1
  }
}

console.log(
  `pregenerate-audio: ${written}/${fixedStrings.length} file(s) written to apps/web/public/audio/${language}`,
)
