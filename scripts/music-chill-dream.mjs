// npm run music:dream
//
// Renders a Chill mode music candidate: Erik Satie's Gymnopédie No. 1 (1888, public domain)
// arranged as warm, hopeful 80s-style dream pop, in code, by Claude on Dec 6, 2026 as a DRAFT
// for Amanda to judge by ear. It is the SOUND of the era only (chorused clean guitar, lush
// pad, big soft reverb, gentle drum machine); nothing is copied from any recording or song,
// and nothing here is a sample or soundfont: every sound is synthesised below.
//
// Why: Amanda on The Parting Glass round 2: "chill, but not like I'm gonna fall asleep or
// start feeling sad". So: Satie's tune, lifted. The original is "Lent et douloureux" (slow
// and sorrowful, ~66-72 bpm); this is 100 bpm with a lilting dotted-quarter (6/8-ish) pulse,
// major-7th shimmer, brighter voicings, a bouncing bass and soft drums.
//
// Source: The Mutopia Project, "Gymnopédie No. 1" (Dover edition of the 1888 original),
// Mutopia-2014/12/14-37, typeset by Evin Robertson, licence line: "Public Domain".
//   https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=37
//   https://www.mutopiaproject.org/ftp/SatieE/gymnopedie_1/gymnopedie_1.ly
// Melody, bass and chords below are read by hand from that LilyPond file and cross-checked
// note by note against Mutopia's MIDI rendering of it (gymnopedie_1.mid, same folder).
// We play the first time through: bars 1-39 (4 bars of the famous Gmaj7 / Dmaj7 swing, the
// tune, and the first-time ending, whose D major chord leads straight back into bar 1's G).
// Arrangement choices (not Satie's): bar 21's D minor chord is lifted to D add9 (F# instead of
// F) under the held E, and most chords get a 7th or 9th added on the pad (DREAM_COLOUR).
//
// Voices: a soft chorused synth lead (with a slow vibrato) doubled by a quiet glass bell an
// octave up; chorused clean "guitar" arpeggios (Karplus-Strong plucks, from the Parting Glass
// script) in eighths; a lush detuned pad; a round bass (root, octave, fifth); a soft drum
// machine: gentle kick, a soft snare with a short gated room, light hats and a 16th shaker.
// Then a big soft hall reverb (pad, bell and guitar mostly), a gentle low-pass, light tape
// saturation and a DC blocker. 39 bars of 3/4 at 100 bpm = 70.2 s, D major. Every tail
// (notes, chorus, reverb, filters) wraps around the loop point, so it loops seamlessly.
//
// Output: public/assets/audio/gymnopedie.m4a (AAC mono, 56 kbps). macOS afconvert encodes.
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { midi, freq } from './music.mjs';
import { pluck, makeReverb } from './music-chill.mjs';

export { midi, freq };

export const RATE = 44100;
export const BPM = 100;
export const BEAT_S = 60 / BPM;
export const BEATS_PER_BAR = 3;
export const EIGHTH_S = BEAT_S / 2;

// --- the score -----------------------------------------------------------------------------
// Each bar: melody as [note, beats] ('r' = rest, a third item '~' = tied into the next bar),
// the bass note on beat 1, and the chord Satie plays on beats 2-3 (the guitar arpeggiates
// it). `colour` is extra pad notes added in this arrangement for shimmer.
const GMAJ7 = { bass: 'G2', chord: ['B3', 'D4', 'F#4'] }; // with G in the bass: Gmaj7
const DMAJ7 = { bass: 'D2', chord: ['A3', 'C#4', 'F#4'] }; // with D in the bass: Dmaj7
const R = [['r', 3]];
const b = (melody, h, colour = []) => ({ melody, bass: h.bass, chord: h.chord, colour });

export const SCORE = [
  // 1-4: the famous swaying intro, bass alone with its chords
  b(R, GMAJ7, ['A4']), b(R, DMAJ7, ['E4']), b(R, GMAJ7, ['A4']), b(R, DMAJ7, ['E4']),
  // 5-12: the tune
  b([['r', 1], ['F#5', 1], ['A5', 1]], GMAJ7, ['A4']),
  b([['G5', 1], ['F#5', 1], ['C#5', 1]], DMAJ7, ['E4']),
  b([['B4', 1], ['C#5', 1], ['D5', 1]], GMAJ7, ['A4']),
  b([['A4', 3]], DMAJ7, ['E4']),
  b([['F#4', 3, '~']], GMAJ7, ['A4']),
  b([['F#4', 3, '~']], DMAJ7, ['E4']),
  b([['F#4', 3, '~']], GMAJ7, ['A4']),
  b([['F#4', 3]], DMAJ7, ['E4']),
  // 13-21: again, rising higher
  b([['r', 1], ['F#5', 1], ['A5', 1]], GMAJ7, ['A4']),
  b([['G5', 1], ['F#5', 1], ['C#5', 1]], DMAJ7, ['E4']),
  b([['B4', 1], ['C#5', 1], ['D5', 1]], GMAJ7, ['A4']),
  b([['A4', 3]], DMAJ7, ['E4']),
  b([['C#5', 3]], { bass: 'F#2', chord: ['A3', 'C#4', 'F#4'] }, ['E4']),
  b([['F#5', 3]], { bass: 'B1', chord: ['B3', 'D4', 'F#4'] }, ['A4']),
  b([['E4', 3, '~']], { bass: 'E2', chord: ['G3', 'B3'] }, ['D4', 'F#4']),
  b([['E4', 3, '~']], { bass: 'E2', chord: ['B3', 'D4', 'G4'] }, ['F#4']),
  b([['E4', 3]], { bass: 'D2', chord: ['F#3', 'A3', 'D4'] }, ['C#4']), // Satie: F3 A3 D4 (Dm)
  // 22-31: the middle, with Satie's C and F naturals
  b([['A4', 1], ['B4', 1], ['C5', 1]], { bass: 'A1', chord: ['A3', 'C4', 'E4'] }, ['G4']),
  b([['E5', 1], ['D5', 1], ['B4', 1]], { bass: 'D2', chord: ['G3', 'B3', 'E4'] }, ['A4']),
  b([['D5', 1], ['C5', 1], ['B4', 1]], { bass: 'D2', chord: ['D3', 'G3', 'B3', 'E4'] }, ['A4']),
  b([['D5', 3, '~']], { bass: 'D2', chord: ['C3', 'E3', 'A3', 'D4'] }, ['F#4']),
  b([['D5', 2], ['D5', 1]], { bass: 'D2', chord: ['C3', 'F#3', 'A3', 'D4'] }, ['E4']),
  b([['E5', 1], ['F5', 1], ['G5', 1]], { bass: 'D2', chord: ['A3', 'C4', 'F4'] }, ['E4']),
  b([['A5', 1], ['C5', 1], ['D5', 1]], { bass: 'D2', chord: ['A3', 'C4', 'E4'] }, ['G4']),
  b([['E5', 1], ['D5', 1], ['B4', 1]], { bass: 'D2', chord: ['D3', 'G3', 'B3', 'E4'] }, ['A4']),
  b([['D5', 3, '~']], { bass: 'D2', chord: ['C3', 'E3', 'A3', 'D4'] }, ['F#4']),
  b([['D5', 2], ['D5', 1]], { bass: 'D2', chord: ['C3', 'F#3', 'A3', 'D4'] }, ['E4']),
  // 32-39: first-time ending, back home to D, which leads into bar 1's G
  b([['G5', 3]], { bass: 'E2', chord: ['B3', 'E4', 'G4'] }, ['F#4']),
  b([['F#5', 3]], { bass: 'F#2', chord: ['A3', 'C#4', 'F#4'] }, ['E4']),
  b([['B4', 1], ['A4', 1], ['B4', 1]], { bass: 'B1', chord: ['B3', 'D4', 'F#4'] }, ['A4']),
  b([['C#5', 1], ['D5', 1], ['E5', 1]], { bass: 'E2', chord: ['C#4', 'E4', 'A4'] }, ['B4']),
  b([['C#5', 1], ['D5', 1], ['E5', 1]], { bass: 'E2', chord: ['A3', 'C#4', 'F#4', 'A4'] }, ['B4']),
  b([['F#4', 3]], { bass: 'E2', chord: ['A3', 'B3', 'D4', 'G4'] }, ['E4']),
  b(R, { bass: 'A2', chord: ['G3', 'C4', 'E4', 'A4', 'C5'] }, ['B4']), // Satie: A/G + C E A C
  b(R, { bass: 'D2', chord: ['A3', 'D4', 'F#4', 'A4', 'D5'] }, ['E4']), // D major
];

export const LENGTH_S = SCORE.length * BEATS_PER_BAR * BEAT_S;

// --- the knobs (linear levels before the final normalise) ----------------------------------
const LEAD = 0.075; // soft synth lead
const LEAD_VIBRATO_CENTS = 9; // slow, late vibrato on held lead notes
const BELL = 0.03; // glass bell an octave above every lead note (0 = off)
const GUITAR = 0.22; // chorused plucked arpeggio, one note per eighth
const PAD = 0.022; // lush detuned pad
const DREAM_COLOUR = 1; // level of the added 7ths/9ths in the pad (0 = Satie's chords only)
const BASS = 0.11; // round bass
const KICK = 0.24;
const SNARE = 0.25;
const HATS = 0.15;
const SHAKER = 0.1;
const CHORUS_MIX = 0.7; // chorus on lead and guitar
const CHORUS_DEPTH_MS = 2.5;
const REVERB_MIX = 1.8; // the big soft hall
const LEAD_VERB = 0.4;
const BELL_VERB = 1;
const GUITAR_VERB = 0.7;
const PAD_VERB = 0.9;
const LOWPASS_HZ = 6500;
const TAPE_DRIVE = 0.3; // soft saturation, 0 = clean
const HUMANISE_S = 0.006;

// The bass pattern per bar, in eighths: [start, semitones above the root, length].
// Root on 1, octave on the "and" of 2 (the lilting dotted-quarter pulse), fifth leading on.
export const BASS_PATTERN = [[0, 0, 3], [3, 12, 2], [5, 7, 1]];
// Drums per bar, in eighths: kick on 1 (and a ghost pushing into the next bar), snare on the
// dotted-quarter backbeat. The snare rests through the 4-bar intro.
const KICKS = [[0, 1], [5, 0.35]];
const SNARES = [3];

// --- helpers ------------------------------------------------------------------------------
function makeRng(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Add src at sample s0 into bus[key] and (times `send`) into the reverb send, wrapping. */
function addTo(bus, key, s0, src, gain, send, envAt = () => 1) {
  const out = bus[key];
  const len = out.length;
  for (let i = 0; i < src.length; i++) {
    const j = (((s0 + i) % len) + len) % len;
    const v = gain * envAt(i) * src[i];
    out[j] += v;
    bus.wet[j] += send * v;
  }
}

/** One cycle of a waveform from harmonic amplitudes, for fast table look-up. */
function table(harmonics, size = 4096) {
  const t = new Float32Array(size + 1);
  for (let i = 0; i <= size; i++) {
    let v = 0;
    harmonics.forEach((a, h) => (v += a * Math.sin((2 * Math.PI * (h + 1) * i) / size)));
    t[i] = v;
  }
  return t;
}
const SOFT_SAW = table([1, 0.42, 0.25, 0.16, 0.1, 0.06, 0.035]); // a mellow, filtered saw
const LEAD_WAVE = table([1, 0.22, 0.08, 0.03]); // round, flute-ish
const look = (t, ph) => {
  const x = (ph - Math.floor(ph)) * (t.length - 1);
  const i = Math.floor(x);
  return t[i] + (x - i) * (t[i + 1] - t[i]);
};

/** Run a stateful filter over a looping buffer twice, so the start sees the end's state. */
function loopFilter(buf, step) {
  for (let i = 0; i < buf.length; i++) step(buf[i]);
  for (let i = 0; i < buf.length; i++) buf[i] = step(buf[i]);
}

function biquad(type, hz, q = Math.SQRT1_2) {
  const w = (2 * Math.PI * hz) / RATE;
  const al = Math.sin(w) / (2 * q);
  const cw = Math.cos(w);
  const a0 = 1 + al;
  const [b0, b1, b2] =
    type === 'lp' ? [(1 - cw) / 2, 1 - cw, (1 - cw) / 2] : [(1 + cw) / 2, -(1 + cw), (1 + cw) / 2];
  const a1 = -2 * cw;
  const a2 = 1 - al;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => {
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}

/** Chorus: the signal plus two slowly swaying delayed copies (whole LFO cycles per loop). */
function chorus(buf, mix, baseMs = 14, depthMs = CHORUS_DEPTH_MS) {
  const len = buf.length;
  const src = Float32Array.from(buf);
  const taps = [
    { cyc: Math.max(1, Math.round(LENGTH_S * 0.31)), ph: 0, base: baseMs },
    { cyc: Math.max(1, Math.round(LENGTH_S * 0.47)), ph: 2.1, base: baseMs * 1.37 },
  ];
  for (let i = 0; i < len; i++) {
    let wet = 0;
    for (const t of taps) {
      const d = ((t.base + depthMs * Math.sin((2 * Math.PI * t.cyc * i) / len + t.ph)) / 1000) * RATE;
      const p = i - d;
      const f = Math.floor(p);
      const fr = p - f;
      const a = src[((f % len) + len) % len];
      const c = src[(((f + 1) % len) + len) % len];
      wet += (a + fr * (c - a)) / taps.length;
    }
    buf[i] = src[i] + mix * wet;
  }
}

// --- the instruments -----------------------------------------------------------------------
/** Melody notes with ties joined: [{ name, start (s), beats }]. Rests are skipped. */
export function melodyNotes() {
  const notes = [];
  let pending = null;
  SCORE.forEach((bar, bi) => {
    let beat = 0;
    for (const [name, beats, tie] of bar.melody) {
      const start = (bi * BEATS_PER_BAR + beat) * BEAT_S;
      if (pending && pending.name === name) pending.beats += beats;
      else if (name !== 'r') notes.push((pending = { name, start, beats }));
      if (name === 'r') pending = null;
      if (!tie) pending = null;
      beat += beats;
    }
  });
  return notes;
}

function addLead(bus, startS, durS, hz, gain) {
  const rel = 0.35;
  const n = Math.round((durS + rel) * RATE);
  const holdN = Math.round(durS * RATE);
  const src = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const vib = LEAD_VIBRATO_CENTS * Math.min(1, Math.max(0, (t - 0.3) / 0.5)) * Math.sin(2 * Math.PI * 4.8 * t);
    ph += (hz * 2 ** (vib / 1200)) / RATE;
    src[i] = look(LEAD_WAVE, ph);
  }
  const aN = Math.round(0.035 * RATE);
  const rN = Math.round(rel * RATE);
  addTo(bus, 'cho', Math.round(startS * RATE), src, gain, LEAD_VERB, (i) => {
    const a = Math.min(1, i / aN);
    return i < holdN ? a : a * Math.max(0, 1 - (i - holdN) / rN) ** 2;
  });
}

function addBell(bus, startS, hz, gain) {
  const n = Math.round(2.2 * RATE);
  const src = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    src[i] =
      (Math.sin(2 * Math.PI * hz * t) * Math.exp(-t / 0.8) +
        0.1 * Math.sin(2 * Math.PI * hz * 2.76 * t) * Math.exp(-t / 0.25)) *
      Math.min(1, t / 0.006);
  }
  addTo(bus, 'dry', Math.round(startS * RATE), src, gain, BELL_VERB);
}

function addPad(bus, startS, durS, hz, gain) {
  const att = 0.45;
  const rel = 1.4;
  const n = Math.round((durS + rel) * RATE);
  const holdN = Math.round(durS * RATE);
  const src = new Float32Array(n);
  for (const [cents, ph0] of [[-9, 0.1], [0, 0.5], [9, 0.8]]) {
    const f = (hz * 2 ** (cents / 1200)) / RATE;
    for (let i = 0; i < n; i++) src[i] += look(SOFT_SAW, ph0 + f * i) / 3;
  }
  const aN = Math.round(att * RATE);
  const rN = Math.round(rel * RATE);
  addTo(bus, 'dry', Math.round(startS * RATE), src, gain, PAD_VERB, (i) => {
    const sw = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, i / aN));
    if (i < holdN) return sw;
    const r = Math.max(0, 1 - (i - holdN) / rN);
    return sw * (0.5 - 0.5 * Math.cos(Math.PI * r));
  });
}

function addGuitar(bus, startS, hz, ringS, gain, seed) {
  const fade = 0.2;
  const src = pluck(hz, ringS + fade, { bright: 0.55, t60: 2.4, position: 0.15, seed });
  const ringN = Math.round(ringS * RATE);
  const fadeN = Math.round(fade * RATE);
  const atkN = Math.round(0.003 * RATE);
  addTo(bus, 'cho', Math.round(startS * RATE), src, gain, GUITAR_VERB, (i) => {
    const a = Math.min(1, i / atkN);
    return i < ringN ? a : a * Math.max(0, 1 - (i - ringN) / fadeN);
  });
}

function addBass(bus, startS, durS, hz, gain) {
  const rel = 0.08;
  const n = Math.round((durS + rel) * RATE);
  const holdN = Math.round(durS * 0.92 * RATE);
  const src = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const w = 2 * Math.PI * hz * (i / RATE);
    src[i] = Math.tanh(1.4 * (Math.sin(w) + 0.18 * Math.sin(2 * w))) * 0.8; // round, a little fur
  }
  const aN = Math.round(0.006 * RATE);
  const rN = Math.round(rel * RATE);
  addTo(bus, 'dry', Math.round(startS * RATE), src, gain, 0.08, (i) => {
    const a = Math.min(1, i / aN);
    const body = 0.75 + 0.25 * Math.exp(-i / (0.25 * RATE)); // a soft pluck at the front
    return a * body * (i < holdN ? 1 : Math.max(0, 1 - (i - holdN) / rN));
  });
}

function kickSample() {
  const n = Math.round(0.4 * RATE);
  const src = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    ph += (50 + 70 * Math.exp(-t * 28)) / RATE;
    src[i] = Math.sin(2 * Math.PI * ph) * Math.exp(-t * 9) * Math.min(1, t / 0.003);
  }
  return src;
}

/** The snare: a soft body + noise, then a short room that is cut off (gated) at ~0.17 s. */
export function snareSample() {
  const n = Math.round(0.4 * RATE);
  const dry = new Float32Array(n);
  const rng = makeRng(5);
  const bp = biquad('hp', 900, 0.8);
  const lp = biquad('lp', 6000);
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const noise = lp(bp(rng() * 2 - 1)) * Math.exp(-t * 22);
    const body = Math.sin(2 * Math.PI * 185 * t) * Math.exp(-t * 30);
    dry[i] = (0.9 * noise + 0.6 * body) * Math.min(1, t / 0.002);
  }
  const room = makeReverb({ feedback: 0.8, damp: 0.25, predelayS: 0.004, lowcutHz: 300, highcutHz: 7000 });
  const out = new Float32Array(n);
  let pkDry = 0;
  let pkWet = 0;
  const wet = dry.map((v) => room(v));
  for (let i = 0; i < n; i++) {
    pkDry = Math.max(pkDry, Math.abs(dry[i]));
    pkWet = Math.max(pkWet, Math.abs(wet[i]));
  }
  const g0 = Math.round(0.15 * RATE);
  const g1 = Math.round(0.19 * RATE);
  for (let i = 0; i < n; i++) {
    const gate = i < g0 ? 1 : i < g1 ? 0.5 + 0.5 * Math.cos((Math.PI * (i - g0)) / (g1 - g0)) : 0;
    const tail = i < g1 ? 1 : 0;
    out[i] = (dry[i] * tail + (0.6 * pkDry * wet[i]) / pkWet) * gate;
  }
  return out;
}

function hatSample(len, decay, seed) {
  const n = Math.round(len * RATE);
  const src = new Float32Array(n);
  const rng = makeRng(seed);
  const hp = biquad('hp', 4000, 0.7);
  for (let i = 0; i < n; i++) src[i] = hp(rng() * 2 - 1) * Math.exp(-(i / RATE) * decay);
  return src;
}

// --- render -------------------------------------------------------------------------------
/** Render the whole loop to floats (-1..1), peak at peakDb dBFS. */
export function render(peakDb = -3) {
  const len = Math.round(LENGTH_S * RATE);
  const bus = { dry: new Float32Array(len), cho: new Float32Array(len), wet: new Float32Array(len) };
  const rng = makeRng(17);
  const jitter = () => (rng() * 2 - 1) * HUMANISE_S;
  const vel = () => 0.88 + 0.24 * rng();
  const at = (s) => Math.round(s * RATE);
  let seed = 1;

  // Melody: soft lead, legato, with the glass bell an octave up.
  for (const n of melodyNotes()) {
    const hz = freq(midi(n.name));
    const dur = n.beats * BEAT_S;
    addLead(bus, n.start, dur * 0.97, hz, LEAD);
    if (BELL > 0) addBell(bus, n.start + 0.01, 2 * hz, BELL * vel());
  }

  const kick = kickSample();
  const snare = snareSample();
  const hat = hatSample(0.05, 70, 3);
  const shaker = hatSample(0.04, 90, 4);

  SCORE.forEach((bar, bi) => {
    const t0 = bi * BEATS_PER_BAR * BEAT_S;
    const root = midi(bar.bass);

    for (const [e, semis, l] of BASS_PATTERN) {
      addBass(bus, t0 + e * EIGHTH_S, l * EIGHTH_S, freq(root + semis), BASS * (e === 0 ? 1 : 0.8));
    }

    // Guitar: the bass an octave up, then the chord, rising and falling in eighths.
    const tones = [root + 12, ...bar.chord.map(midi)].sort((x, y) => x - y);
    const up = [...tones, tones[1] + 12];
    const order = [0, 1, 2, 3, 2, 1].map((k) => up[Math.min(k, up.length - 1)]);
    order.forEach((m, e) => {
      const g = GUITAR * vel() * (e === 0 || e === 3 ? 1 : 0.75);
      addGuitar(bus, t0 + e * EIGHTH_S + jitter(), freq(m), 2.5 * EIGHTH_S, g, seed++);
    });

    // Drums.
    for (const [e, v] of KICKS) addTo(bus, 'dry', at(t0 + e * EIGHTH_S), kick, KICK * v, 0.03);
    if (bi >= 4) for (const e of SNARES) addTo(bus, 'dry', at(t0 + e * EIGHTH_S + jitter() * 0.5), snare, SNARE, 0.12);
    for (let e = 0; e < 6; e++) {
      addTo(bus, 'dry', at(t0 + e * EIGHTH_S + jitter() * 0.5), hat, HATS * (e % 3 === 0 ? 0.6 : 1) * vel(), 0.1);
      addTo(bus, 'dry', at(t0 + (e + 0.5) * EIGHTH_S + jitter() * 0.5), shaker, SHAKER * vel(), 0.1);
    }
  });

  // Pad: one swell per run of identical chords (bars 1-16 alternate, so mostly one per bar).
  const runs = [];
  SCORE.forEach((bar, bi) => {
    const key = [...bar.chord, '|', ...bar.colour].join(' ');
    const last = runs[runs.length - 1];
    if (last && last.key === key) last.bars++;
    else runs.push({ key, bar, start: bi, bars: 1 });
  });
  const barS = BEATS_PER_BAR * BEAT_S;
  for (const r of runs) {
    for (const note of r.bar.chord) addPad(bus, r.start * barS, r.bars * barS, freq(midi(note)), PAD);
    for (const note of r.bar.colour) {
      addPad(bus, r.start * barS, r.bars * barS, freq(midi(note)), PAD * 0.8 * DREAM_COLOUR);
    }
  }

  // Effects: chorus on lead + guitar, then the hall on the send, all wrapped over the loop.
  chorus(bus.cho, CHORUS_MIX);
  loopFilter(bus.wet, makeReverb({ feedback: 0.935, damp: 0.3, predelayS: 0.04, lowcutHz: 220, highcutHz: 6000 }));
  const out = bus.dry;
  for (let i = 0; i < len; i++) out[i] += bus.cho[i] + REVERB_MIX * bus.wet[i];

  if (TAPE_DRIVE > 0) {
    let pk0 = 0;
    for (const v of out) pk0 = Math.max(pk0, Math.abs(v));
    const norm = Math.tanh(TAPE_DRIVE);
    for (let i = 0; i < len; i++) out[i] = Math.tanh((TAPE_DRIVE * out[i]) / pk0) / norm;
  }
  loopFilter(out, biquad('lp', LOWPASS_HZ));
  loopFilter(out, biquad('hp', 28));

  let pk = 0;
  for (const v of out) pk = Math.max(pk, Math.abs(v));
  const gain = 10 ** (peakDb / 20) / pk;
  for (let i = 0; i < len; i++) out[i] *= gain;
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
  const dest = path.join(ROOT, 'public/assets/audio/gymnopedie.m4a');
  await mkdir(path.dirname(dest), { recursive: true });
  const tmp = await mkdtemp(path.join(tmpdir(), 'bb-music-dream-'));
  try {
    const wavPath = path.join(tmp, 'gymnopedie.wav');
    await writeFile(wavPath, wav16(render()));
    if (process.argv.includes('--wav')) {
      const keep = path.join(ROOT, 'raw-sounds', 'gymnopedie-preview.wav');
      await mkdir(path.dirname(keep), { recursive: true });
      execFileSync('cp', [wavPath, keep]);
      console.log(`Preview WAV: ${path.relative(ROOT, keep)}`);
    }
    execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '56000', wavPath, dest]);
    console.log(`${LENGTH_S.toFixed(1)} s, ${SCORE.length} bars of 3/4 at ${BPM} bpm -> ${path.relative(ROOT, dest)}`);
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
