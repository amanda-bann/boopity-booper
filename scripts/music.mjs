// npm run music
//
// Renders the Sprint music: a chiptune "In the Hall of the Mountain King" (Grieg, 1875,
// public domain), arranged in code by Claude on Dec 4, 2026 as a draft for Amanda to judge.
// It replaces nothing she made; she may still make her own in BeepBox.
//
// Voices: a soft lead (a square wave blended with a triangle: still chiptune, less bleepy),
// an octave-up triangle that doubles the lead on the repeats, a triangle bass on root and
// fifth, a soft kick and a quiet hi-hat.
// Dec 4, Amanda's first listen: "a little bleepy, speed is good, a little quieter". So the
// thin 25% / 12.5% pulses became the softer blend, notes are held longer with a gentler
// attack, the low-pass came down from 7 kHz to 3.5 kHz, and MUSIC_VOLUME went 0.45 -> 0.32.
// 16 bars at 120 bpm = 32 s, B minor, then the tune again a fifth higher. The game loops it
// and raises the playback rate from 1.0x to MUSIC_MAX_RATE as the dog speeds up.
//
// Output: public/assets/audio/mountain-king.m4a (AAC; music is not timing-critical, and WAV
// would be ~2.8 MB). macOS afconvert does the encoding.
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const RATE = 44100;
export const BPM = 120;
export const EIGHTH_S = 60 / BPM / 2;
export const EIGHTHS_PER_BAR = 8;

const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "C#4", "E#4", "B3", "F##4" -> MIDI number (C4 = 60). */
export function midi(name) {
  const m = /^([A-G])(#{0,2}|b?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`Bad note ${name}`);
  const acc = m[2] === 'b' ? -1 : m[2].length;
  return 12 * (Number(m[3]) + 1) + NAMES[m[1]] + acc;
}

export const freq = (n) => 440 * 2 ** ((n - 69) / 12);

// The tune, bar by bar: [note, length in eighths]. Every bar is 8 eighths (tests check it).
const A1 = [['B3', 1], ['C#4', 1], ['D4', 1], ['E4', 1], ['F#4', 1], ['D4', 1], ['F#4', 2]];
const A2 = [['E#4', 1], ['C#4', 1], ['E#4', 2], ['E4', 1], ['C4', 1], ['E4', 2]];
const A3 = [['B3', 1], ['C#4', 1], ['D4', 1], ['E4', 1], ['F#4', 1], ['D4', 1], ['F#4', 1], ['B4', 1]];
const A4 = [['A4', 1], ['F#4', 1], ['D4', 1], ['F#4', 1], ['A4', 4]];
// The same phrase a fifth higher (F# minor).
const B1 = [['F#4', 1], ['G#4', 1], ['A4', 1], ['B4', 1], ['C#5', 1], ['A4', 1], ['C#5', 2]];
const B2 = [['B#4', 1], ['G#4', 1], ['B#4', 2], ['B4', 1], ['G4', 1], ['B4', 2]];
const B3 = [['F#4', 1], ['G#4', 1], ['A4', 1], ['B4', 1], ['C#5', 1], ['A4', 1], ['C#5', 1], ['F#5', 1]];
const B4 = [['E5', 1], ['C#5', 1], ['A4', 1], ['C#5', 1], ['E5', 4]];

// Each bar: the melody, whether the octave double plays, the bass root and fifth, drums on.
export const SCORE = [
  ...[A1, A2, A3, A4].map((m) => ({ melody: m, double: false, bass: ['B2', 'F#2'], kick: true, hat: false })),
  ...[A1, A2, A3, A4].map((m) => ({ melody: m, double: true, bass: ['B2', 'F#2'], kick: true, hat: true })),
  ...[B1, B2, B3, B4].map((m) => ({ melody: m, double: false, bass: ['F#2', 'C#3'], kick: true, hat: true })),
  ...[B1, B2, B3, B4].map((m) => ({ melody: m, double: true, bass: ['F#2', 'C#3'], kick: true, hat: true })),
];

export const LENGTH_S = SCORE.length * EIGHTHS_PER_BAR * EIGHTH_S;

// Levels (linear, before the final normalise).
const LEAD = 0.22;
const DOUBLE = 0.09;
const BASS = 0.3;
const KICK = 0.32;
const HAT = 0.035;
const LOWPASS_HZ = 3500;

/** Attack-decay-sustain-release envelope at time t (s) for a note held for `hold` s. */
function env(t, hold, { a = 0.01, d = 0.08, s = 0.7, r = 0.05 } = {}) {
  if (t < 0) return 0;
  if (t < a) return t / a;
  if (t < a + d) return 1 - ((1 - s) * (t - a)) / d;
  if (t < hold) return s;
  if (t < hold + r) return s * (1 - (t - hold) / r);
  return 0;
}

const pulse = (phase, duty) => (phase % 1 < duty ? 1 : -1);
const triangle = (phase) => 1 - 4 * Math.abs((phase % 1) - 0.5);
/** The lead: mostly triangle, some square for the chiptune edge. */
export const softLead = (phase) => 0.4 * pulse(phase, 0.5) + 0.6 * triangle(phase);

/** Add one note into the buffer (phase-continuous within the note). */
function addNote(out, start, durS, hz, wave, gain, holdFrac) {
  const hold = durS * holdFrac;
  const n = Math.ceil((hold + 0.04) * RATE);
  const s0 = Math.round(start * RATE);
  for (let i = 0; i < n && s0 + i < out.length; i++) {
    const t = i / RATE;
    out[s0 + i] += gain * env(t, hold) * wave(t * hz);
  }
}

function addKick(out, start) {
  const s0 = Math.round(start * RATE);
  const n = Math.round(0.12 * RATE);
  let ph = 0;
  for (let i = 0; i < n && s0 + i < out.length; i++) {
    const t = i / RATE;
    const hz = 45 + 110 * Math.exp(-t * 40); // pitch drops fast: a soft "thump"
    ph += hz / RATE;
    out[s0 + i] += KICK * Math.exp(-t * 25) * Math.sin(2 * Math.PI * ph);
  }
}

function addHat(out, start, rng) {
  const s0 = Math.round(start * RATE);
  const n = Math.round(0.03 * RATE);
  let prev = 0;
  for (let i = 0; i < n && s0 + i < out.length; i++) {
    const x = rng() * 2 - 1;
    const hp = x - prev; // crude high-pass: keeps the hiss, drops the rumble
    prev = x;
    out[s0 + i] += HAT * Math.exp((-i / RATE) * 120) * hp;
  }
}

/** Render the whole loop to floats (-1..1), peak at peakDb dBFS. */
export function render(peakDb = -3) {
  const out = new Float32Array(Math.ceil(LENGTH_S * RATE));
  let seed = 3;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  SCORE.forEach((bar, b) => {
    const barStart = b * EIGHTHS_PER_BAR * EIGHTH_S;
    let pos = 0;
    for (const [name, len] of bar.melody) {
      const t = barStart + pos * EIGHTH_S;
      const dur = len * EIGHTH_S;
      const hold = len === 1 ? 0.75 : 0.9; // eighths short but not clipped, long notes held
      const hz = freq(midi(name));
      addNote(out, t, dur, hz, softLead, LEAD, hold);
      if (bar.double) addNote(out, t, dur, hz * 2, triangle, DOUBLE, hold);
      pos += len;
    }
    for (let q = 0; q < 4; q++) {
      const t = barStart + q * 2 * EIGHTH_S;
      addNote(out, t, 2 * EIGHTH_S, freq(midi(bar.bass[q % 2])), triangle, BASS, 0.55);
      if (bar.kick && q % 2 === 0) addKick(out, t);
      if (bar.hat) addHat(out, t + EIGHTH_S, rng);
    }
  });
  // Soften the edges (one-pole low-pass at LOWPASS_HZ): soft but happy.
  const k = 1 - Math.exp((-2 * Math.PI * LOWPASS_HZ) / RATE);
  let y = 0;
  for (let i = 0; i < out.length; i++) out[i] = y += k * (out[i] - y);
  let pk = 0;
  for (const v of out) pk = Math.max(pk, Math.abs(v));
  const g = 10 ** (peakDb / 20) / pk;
  for (let i = 0; i < out.length; i++) out[i] *= g;
  return out;
}

function wav16(samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write('WAVEfmt ', 8, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(RATE, 24);
  buf.writeUInt32LE(RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  return buf;
}

async function main() {
  const ROOT = path.resolve(import.meta.dirname, '..');
  const dest = path.join(ROOT, 'public/assets/audio/mountain-king.m4a');
  await mkdir(path.dirname(dest), { recursive: true });
  const tmp = await mkdtemp(path.join(tmpdir(), 'bb-music-'));
  try {
    const wavPath = path.join(tmp, 'mountain-king.wav');
    await writeFile(wavPath, wav16(render()));
    if (process.argv.includes('--wav')) {
      const keep = path.join(ROOT, 'raw-sounds', 'mountain-king-preview.wav');
      await mkdir(path.dirname(keep), { recursive: true });
      execFileSync('cp', [wavPath, keep]);
      console.log(`Preview WAV: ${path.relative(ROOT, keep)}`);
    }
    execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '96000', wavPath, dest]);
    console.log(`${LENGTH_S.toFixed(1)} s, ${SCORE.length} bars at ${BPM} bpm -> ${path.relative(ROOT, dest)}`);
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
