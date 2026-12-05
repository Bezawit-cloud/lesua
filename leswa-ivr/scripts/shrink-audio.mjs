// Re-encode prompts to a lower bitrate so the deployable bundle stays small.
// Originals are kept in .audio-original/ (gitignored). Safe to re-run: it always
// reads from .audio-original/ and writes to public/audio/.
import { readdir, readFile, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import { MPEGDecoder } from "mpg123-decoder";
import lamejs from "@breezystack/lamejs";

const KBPS = Number(process.env.KBPS || 32);
const root = path.resolve(".audio-original");
const out = path.resolve("public/audio");
const LANGS = ["am", "om", "ti"];

const decoder = new MPEGDecoder();
await decoder.ready;

function encode(pcm16, sampleRate) {
  const enc = new lamejs.Mp3Encoder(1, sampleRate, KBPS);
  const chunks = [];
  const block = 1152;
  for (let i = 0; i < pcm16.length; i += block) {
    const slice = pcm16.subarray(i, Math.min(i + block, pcm16.length));
    const buf = enc.encodeBuffer(slice);
    if (buf.length) chunks.push(Buffer.from(buf));
  }
  const tail = enc.flush();
  if (tail.length) chunks.push(Buffer.from(tail));
  return Buffer.concat(chunks);
}

function toMono(channelData) {
  if (channelData.length === 1) return channelData[0];
  const [a, b] = channelData;
  const mono = new Float32Array(a.length);
  for (let i = 0; i < a.length; i += 1) mono[i] = (a[i] + b[i]) / 2;
  return mono;
}

let before = 0;
let after = 0;
let count = 0;

for (const lang of LANGS) {
  const dir = path.join(root, lang);
  const files = (await readdir(dir)).filter((f) => f.endsWith(".mp3")).sort();
  for (const file of files) {
    const src = path.join(dir, file);
    const dest = path.join(out, lang, file);
    const bytes = await readFile(src);
    const { channelData, samplesDecoded, sampleRate } = decoder.decode(
      new Uint8Array(bytes),
    );
    if (!samplesDecoded) {
      console.warn(`skip (decode failed): ${src}`);
      continue;
    }
    const mono = toMono(channelData);
    const pcm = new Int16Array(mono.length);
    for (let i = 0; i < mono.length; i += 1) {
      const s = Math.max(-1, Math.min(1, mono[i]));
      pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    const encoded = encode(pcm, sampleRate);
    await writeFile(dest, encoded);
    const sizes = await Promise.all([stat(src), stat(dest)]);
    before += sizes[0].size;
    after += sizes[1].size;
    count += 1;
    console.log(
      `${lang}/${file}: ${(sizes[0].size / 1024).toFixed(0)}K -> ${(sizes[1].size / 1024).toFixed(0)}K`,
    );
  }
}

decoder.free();
console.log(
  `\n${count} clips re-encoded at ${KBPS} kbps: ${(before / 1048576).toFixed(2)} MB -> ${(after / 1048576).toFixed(2)} MB`,
);
