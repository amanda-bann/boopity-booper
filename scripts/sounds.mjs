// npm run sounds              the sounds the game plays (GAME_SOUNDS: boop, sneeze;
//                             plus OPTIONAL_SOUNDS: bloop, if raw-sounds/bloop/ exists)
// npm run sounds -- <name>    just raw-sounds/<name>/, e.g. a new huff to try out
//
// Reads Amanda's recordings (gitignored; the first audio file in each folder) and writes
// game-ready copies to public/assets/audio/<name>.wav:
//   - decoded with macOS afconvert to mono, 16-bit, 44.1 kHz,
//   - leading and trailing silence trimmed (so a boop sounds the instant the nose is hit),
//   - a tiny fade in and a gentle fade out (no clicks at the cut points),
//   - peak set per sound (TARGETS below), so they sit together at the right loudness.
// WAV, not AAC/MP3: compressed formats pad the start with silence, which would delay
// every boop. These clips are short, so WAV stays small.
import { readdir, mkdir, mkdtemp, rm, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const RAW = path.join(ROOT, 'raw-sounds');
const OUT = path.join(ROOT, 'public/assets/audio');
const RATE = 44100;
const EXTS = new Set(['.m4a', '.wav', '.aif', '.aiff', '.caf', '.mp3', '.mp4', '.aac']);

// Peak level in dBFS per sound. The sneeze is the loudest on purpose (it should stand
// out); a huff, if one comes back, is soft. Tune here, then rerun.
export const TARGETS = { boop: -3, sneeze: -1, huff: -5, bloop: -6 };

// What the game loads (src/scenes/Preload.js). Other raw-sounds/ folders, such as huff/
// (out for now, Dec 4), are only processed when named, so they never ship by accident.
export const GAME_SOUNDS = ['boop', 'sneeze'];
// Lamp mode's wax sound. Optional: it is processed by a plain `npm run sounds` when
// raw-sounds/bloop/ exists and skipped quietly when not, and the game copes without it.
export const OPTIONAL_SOUNDS = ['bloop'];
const DEFAULT_TARGET = -3;

const WIN = Math.round(RATE * 0.01); // 10 ms loudness windows

/** RMS of each 10 ms window, in dB relative to full scale. */
export function envelopeDb(samples, win = WIN) {
  const out = [];
  for (let i = 0; i < samples.length; i += win) {
    let s = 0;
    const end = Math.min(i + win, samples.length);
    for (let j = i; j < end; j++) s += samples[j] * samples[j];
    const rms = Math.sqrt(s / (end - i));
    out.push(rms > 0 ? 20 * Math.log10(rms) : -120);
  }
  return out;
}

/**
 * Where the sound really is: from the first window within startDb of the loudest window
 * to the last within endDb, padded a little. Returns sample indexes [start, end).
 */
export function findSound(samples, { startDb = -40, endDb = -45, padBefore = 0.005, padAfter = 0.06, rate = RATE, win = WIN } = {}) {
  const env = envelopeDb(samples, win);
  const loudest = Math.max(...env);
  const first = env.findIndex((d) => d >= loudest + startDb);
  let last = env.length - 1;
  while (last > first && env[last] < loudest + endDb) last--;
  const start = Math.max(0, first * win - Math.round(padBefore * rate));
  const end = Math.min(samples.length, (last + 1) * win + Math.round(padAfter * rate));
  return [start, end];
}

/** Linear fade in over inS seconds and out over outS seconds, in place. */
export function fade(samples, inS = 0.003, outS = 0.06, rate = RATE) {
  const fi = Math.min(samples.length, Math.round(inS * rate));
  const fo = Math.min(samples.length, Math.round(outS * rate));
  for (let i = 0; i < fi; i++) samples[i] *= i / fi;
  for (let i = 0; i < fo; i++) samples[samples.length - 1 - i] *= i / fo;
  return samples;
}

/** Scale so the loudest sample sits at peakDb dBFS. */
export function normalise(samples, peakDb) {
  let pk = 0;
  for (const v of samples) pk = Math.max(pk, Math.abs(v));
  if (pk === 0) return samples;
  const g = 10 ** (peakDb / 20) / pk;
  for (let i = 0; i < samples.length; i++) samples[i] *= g;
  return samples;
}

/** The whole chain: float samples (-1..1) in, processed float samples out. */
export function processSound(samples, peakDb = DEFAULT_TARGET, rate = RATE) {
  const [start, end] = findSound(samples, { rate });
  const clip = Float32Array.from(samples.subarray(start, end));
  return normalise(fade(clip, 0.003, 0.06, rate), peakDb);
}

/** Read a 16-bit PCM WAV (as afconvert writes it) into floats. */
export function readWav16(buf) {
  let o = 12;
  let channels = 1;
  while (o + 8 <= buf.length) {
    const id = buf.toString('ascii', o, o + 4);
    const size = buf.readUInt32LE(o + 4);
    if (id === 'fmt ') channels = buf.readUInt16LE(o + 10);
    if (id === 'data') {
      const n = Math.floor(size / 2 / channels);
      const out = new Float32Array(n);
      for (let i = 0; i < n; i++) out[i] = buf.readInt16LE(o + 8 + i * 2 * channels) / 32768;
      return out;
    }
    o += 8 + size + (size % 2);
  }
  throw new Error('No data chunk in WAV');
}

/** Write mono floats as a 16-bit PCM WAV (dithering is not worth it at these levels). */
export function writeWav16(samples, rate = RATE) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write('WAVEfmt ', 8, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(v < 0 ? v * 32768 : v * 32767), 44 + i * 2);
  }
  return buf;
}

async function main() {
  const only = process.argv[2];
  const names = only ? [only] : [...GAME_SOUNDS, ...OPTIONAL_SOUNDS];
  await mkdir(OUT, { recursive: true });
  const tmp = await mkdtemp(path.join(tmpdir(), 'bb-sounds-'));
  try {
    for (const name of names) {
      const dir = path.join(RAW, name);
      const files = (await readdir(dir).catch(() => [])).filter((f) => EXTS.has(path.extname(f).toLowerCase())).sort();
      if (!files.length) {
        console.log(`${name}: no recording in raw-sounds/${name}/, skipped`);
        continue;
      }
      if (files.length > 1) console.log(`${name}: ${files.length} files; using ${files[0]}`);
      const decoded = path.join(tmp, `${name}.wav`);
      execFileSync('afconvert', ['-f', 'WAVE', '-d', `LEI16@${RATE}`, '-c', '1', path.join(dir, files[0]), decoded]);
      const raw = readWav16(await readFile(decoded));
      const out = processSound(raw, TARGETS[name] ?? DEFAULT_TARGET);
      const dest = path.join(OUT, `${name}.wav`);
      const wav = writeWav16(out);
      await writeFile(dest, wav);
      console.log(
        `${name}: ${(raw.length / RATE).toFixed(2)} s -> ${(out.length / RATE).toFixed(2)} s, ` +
          `peak ${TARGETS[name] ?? DEFAULT_TARGET} dBFS, ${(wav.length / 1024).toFixed(0)} KB -> ${path.relative(ROOT, dest)}`,
      );
    }
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
