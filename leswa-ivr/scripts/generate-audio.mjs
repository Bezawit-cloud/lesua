/**
 * Generates the fixed IVR prompt recordings into public/audio/<language>/<prompt>.mp3.
 *
 * Free providers, no caller installs anything (the files are served like any
 * other IVR recording):
 *   edge   Amharic only, via edge-tts (pip install edge-tts); no account, no key.
 *   addis  am, om and ti via Addis AI; the free signup credit covers this
 *          catalogue (see README). Needs ADDIS_API_KEY.
 *
 * Prompts that still contain {placeholders} are skipped: the caller fills those
 * at run time, so they are stitched from fixed clips plus digit segments later.
 *
 * Usage:
 *   node scripts/generate-audio.mjs
 *   node scripts/generate-audio.mjs --lang=am
 *   node scripts/generate-audio.mjs --only=welcome,menu
 *   node scripts/generate-audio.mjs --tts=addis --lang=om,ti
 *   node scripts/generate-audio.mjs --force
 */

import { spawn } from "node:child_process";
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PROMPTS } from "../src/i18n/prompts.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outRoot = path.join(root, "public", "audio");
const LANGS = ["am", "om", "ti"];

// Every language speaks in a woman's voice: Mekdes (am), Hawi (om) and Senait
// (ti) are the female voices in the edge-tts and Addis AI catalogues.
const DEFAULTS = {
  edge: { am: "am-ET-MekdesNeural" },
  addis: { am: "am-hamen", om: "om-hawi", ti: "ti-senait" },
};

const args = process.argv.slice(2);
const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const langs = (flag("lang")?.split(",") || LANGS).filter((l) => LANGS.includes(l));
const only = flag("only")?.split(",");
const force = args.includes("--force");
const provider = flag("tts");
const hasAddisKey = Boolean(process.env.ADDIS_API_KEY);

for (const lang of langs) {
  if (provider && provider !== "edge" && provider !== "addis") {
    console.error(`Unknown --tts=${provider}. Use edge or addis.`);
    process.exit(1);
  }
  if (!provider || provider === "addis") {
    if (hasAddisKey) break;
    if (!provider) continue;
    console.error("Addis AI needs ADDIS_API_KEY in the environment (free signup credit).");
    process.exit(1);
  }
}

const isDynamic = (text) => /\{[a-zA-Z]+\}/.test(text);

function runEdge(voice, text, file, rate) {
  return new Promise((resolve, reject) => {
    const [cmd, ...pre] = (process.env.PYTHON || "python").split(" ");
    const child = spawn(
      cmd,
      [...pre, "-m", "edge_tts", "--voice", voice, `--rate=${rate}`, "--text", text, "--write-media", file],
      { stdio: ["ignore", "ignore", "pipe"] }
    );
    let errors = "";
    child.stderr.on("data", (chunk) => (errors += chunk));
    child.on("error", (err) =>
      reject(new Error(`edge-tts is not available (pip install edge-tts): ${err.message}`))
    );
    child.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(errors.trim() || `edge-tts exited with ${code}`))
    );
  });
}

async function runAddis(voice, lang, text, file) {
  let AddisAI;
  try {
    ({ default: AddisAI } = await import("addisai"));
  } catch {
    throw new Error("Addis AI SDK is not installed (npm install addisai).");
  }
  const addis = new AddisAI({ apiKey: process.env.ADDIS_API_KEY });
  const clip = await addis.voice.generate({
    voiceId: voice,
    text,
    language: lang,
    outputFormat: "mp3_44100",
  });
  await clip.toFile(file);
}

async function exists(file) {
  try {
    return (await stat(file)).size > 1024;
  } catch {
    return false;
  }
}

let made = 0;
let skipped = 0;
let failed = 0;

for (const lang of langs) {
  const useAddis = provider === "addis" || (!provider && hasAddisKey);
  const voice = DEFAULTS.addis[lang];
  if (!useAddis && !DEFAULTS.edge[lang]) {
    console.log(`${lang}: skipped (no free voice for this language without Addis AI)`);
    skipped += Object.keys(PROMPTS).length;
    continue;
  }
  await mkdir(path.join(outRoot, lang), { recursive: true });

  for (const [key, entry] of Object.entries(PROMPTS)) {
    if (only && !only.includes(key)) continue;
    const text = entry[lang];
    if (!text) continue;

    if (isDynamic(text)) {
      console.log(`${lang}/${key}: skipped (dynamic prompt, needs digit segments)`);
      skipped += 1;
      continue;
    }

    const file = path.join(outRoot, lang, `${key}.mp3`);
    if (!force && (await exists(file))) {
      skipped += 1;
      continue;
    }

    const rate = key === "emergency" ? "-25%" : "-12%";
    try {
      if (useAddis) await runAddis(voice, lang, text, file);
      else await runEdge(DEFAULTS.edge[lang], text, file, rate);
      console.log(`${lang}/${key}: written`);
      made += 1;
    } catch (err) {
      console.error(`${lang}/${key}: failed — ${err.message}`);
      failed += 1;
    }
  }
}

console.log(`\ndone: ${made} written, ${skipped} skipped${failed ? `, ${failed} failed` : ""}.`);
if (failed) process.exit(1);
