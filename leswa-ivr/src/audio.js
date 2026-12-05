import { language } from "./i18n/languages";

/**
 * Audio prompts for the IVR.
 *
 * A real IVR plays recorded files down the telephone line, so a caller on a
 * buttoned phone hears them without installing anything. This module follows
 * the same order for every prompt part:
 *
 *   1. the recorded prompt file, when it exists,
 *   2. in this browser demo only, a stand-in demo voice,
 *   3. captions, which are always shown.
 *
 * Prompt text is never hidden behind audio, and callers are never asked to
 * install a voice. See public/audio/README.txt for the file naming.
 */

const base = import.meta.env.BASE_URL || "/";
const available = new Map();
let token = 0;
let currentAudio = null;
let stopHandlers = [];

function synth() {
  if (typeof window === "undefined") return null;
  return window.speechSynthesis || null;
}

export function clipPath(lang, key) {
  const root = base.endsWith("/") ? base : `${base}/`;
  return `${root}audio/${lang}/${key}.mp3`;
}

async function hasClip(url) {
  if (available.has(url)) return available.get(url);
  let found = false;
  try {
    const res = await fetch(url, { method: "HEAD", cache: "no-store" });
    const type = (res.headers.get("content-type") || "").toLowerCase();
    found = res.ok && type.startsWith("audio/");
  } catch {
    found = false;
  }
  available.set(url, found);
  return found;
}

let voices = [];
let wired = false;

function loadVoices() {
  const s = synth();
  if (s) voices = s.getVoices() || [];
}

function wireVoices() {
  if (wired) return;
  const s = synth();
  if (!s) return;
  wired = true;
  loadVoices();
  if (typeof s.addEventListener === "function") s.addEventListener("voiceschanged", loadVoices);
  s.onvoiceschanged = loadVoices;
}

function demoVoiceFor(code) {
  wireVoices();
  if (!voices.length) loadVoices();
  const target = (language(code).speech || "").toLowerCase();
  const prefix = target.slice(0, 2);
  const norm = (v) => String(v.lang || "").toLowerCase().replace("_", "-");
  return (
    voices.find((v) => norm(v) === target) ||
    voices.find((v) => norm(v).startsWith(prefix + "-")) ||
    voices.find((v) => norm(v) === prefix) ||
    null
  );
}

function playFile(url) {
  return new Promise((resolve) => {
    const el = new Audio(url);
    currentAudio = el;
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      if (currentAudio === el) currentAudio = null;
      resolve(ok);
    };
    stopHandlers.push(() => {
      try {
        el.pause();
      } catch {
        /* ignore */
      }
      finish(false);
    });
    el.onended = () => finish(true);
    el.onerror = () => finish(false);
    const playing = el.play();
    if (playing && typeof playing.catch === "function") playing.catch(() => finish(false));
  });
}

function speakPart(text, code) {
  return new Promise((resolve) => {
    const s = synth();
    if (!s || !text) return resolve(false);
    const voice = demoVoiceFor(code);
    if (!voice) return resolve(false);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.98;
    utterance.pitch = 1;
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };
    stopHandlers.push(() => finish(false));
    utterance.onend = () => finish(true);
    utterance.onerror = () => finish(false);
    s.speak(utterance);
  });
}

export function stopAudio() {
  token += 1;
  if (currentAudio) {
    try {
      currentAudio.pause();
    } catch {
      /* ignore */
    }
    currentAudio = null;
  }
  const handlers = stopHandlers;
  stopHandlers = [];
  handlers.forEach((fn) => fn());
  const s = synth();
  if (s) s.cancel();
}

/**
 * Plays prompt parts in order, like an IVR stitching fixed clips. onSource
 * reports "loading" | "recording" | "demo-voice" | "captions" | "muted";
 * onDone fires when the last part finishes or when playback is replaced.
 */
export async function playParts({ parts, lang, demoVoice = true, onSource, onDone }) {
  stopAudio();
  const mine = token;
  stopHandlers = [];
  const report = (s) => {
    if (mine === token && onSource) onSource(s);
  };
  const done = () => {
    if (mine === token && onDone) onDone();
  };

  if (!parts || !parts.length) {
    report("captions");
    done();
    return;
  }

  report("loading");
  let usedRecording = false;
  let usedVoice = false;

  for (const part of parts) {
    if (mine !== token) return;
    const url = clipPath(lang, part.key);
    const recorded = await hasClip(url);
    if (mine !== token) return;

    if (recorded) {
      if (!usedRecording) report("recording");
      const ok = await playFile(url);
      if (mine !== token) return;
      if (ok) {
        usedRecording = true;
        continue;
      }
    }

    if (demoVoice && part.text) {
      if (!usedRecording && !usedVoice) report("demo-voice");
      const ok = await speakPart(part.text, lang);
      if (mine !== token) return;
      if (ok) {
        usedVoice = true;
        continue;
      }
    }
  }

  if (mine !== token) return;
  report(usedRecording ? "recording" : usedVoice ? "demo-voice" : "captions");
  done();
}
