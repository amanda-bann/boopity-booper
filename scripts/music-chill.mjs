// npm run music:chill
//
// Renders the Chill mode music: a slow, mellow "lo-fi tavern" take on "The Parting Glass"
// (traditional Scottish/Irish, public domain), arranged in code by Claude on Dec 6, 2026 as
// a DRAFT for Amanda to judge by ear. Nothing here is a recording, sample or soundfont:
// every sound is synthesised below.
//
// Melody source: The Session, tune 6275, setting #34291 (E minor), the familiar song air:
//   https://thesession.org/tunes/6275#setting34291
// cross-checked against settings #18109 and #35698 on the same page (same notes, small
// ornament differences). Chord ideas loosely follow setting #58159 there (A minor, moved
// to E minor). The tune is written out by hand below as note data.
//
// Voices: a plucked-string lead (Karplus-Strong, nylon / bouzouki-ish, with a second string
// a few cents sharp for a gentle double-course shimmer), plucked arpeggios and a plucked
// bass on the chord roots, a soft pad following the chords, a very quiet E-B drone,
// a soft heartbeat thump on beats 1 and 3, a brushed shaker, and a whisper of tape hiss and
// vinyl crackle. Then a slight tape wow, a gentle 2-pole low-pass and a DC blocker.
// 16 bars of 4/4 (the whole verse: A A B A, "Of all the money..." to "...joy be with you
// all") at 72 bpm = 53.3 s, E minor. The last bar's B-A pickup leads back into bar 1, and
// every tail (notes, pad, reverb, filters, wow) wraps around the loop point, so it loops
// seamlessly.
//
// Round 2, Dec 6: Amanda asked for more ethereal ("sounds good, but could be more ethereal").
// Same tune, tempo and plucked character; what changed:
// - a soft hall reverb (Freeverb-style: 8 damped combs + 4 all-passes, ~3.3 s tail,
//   low-passed), fed through per-voice sends: pad and bell mostly wet, arpeggio fairly
//   wet, lead lighter.
//   Its tail runs through the loop twice so the start already carries the end's tail.
// - the pad is now the bed: three slowly drifting voices (slow chorus) plus an airy octave-up
//   layer, slower swells in and out, twice as loud.
// - lead: softer pluck onset, longer sustain, notes ring on under the next one; a quiet glassy
//   bell an octave up on the held downbeat notes only (about 1 note in 5).
// - earthy parts pulled back: thump, shaker and crackle much quieter, hiss a faint whisper.
// - a touch brighter (low-pass 2.8 -> 4 kHz) and less tape squash, so it shimmers.
// Constants below show the round 1 value in brackets where round 2 changed it.
//
// Output: public/assets/audio/parting-glass.m4a (AAC mono, 64 kbps). macOS afconvert encodes.
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { midi, freq } from './music.mjs';

export { midi, freq };

export const RATE = 44100;
export const BPM = 72;
export const EIGHTH_S = 60 / BPM / 2;
export const EIGHTHS_PER_BAR = 8;

// The tune (L:1/8, so a length of 2 is a quarter note), bar by bar: [note, eighths].
// ABC "G2 E2 E2 DE" is G4 E4 E4 D4 E4; lower-case "e" is E5. Every bar is 8 eighths.
const V1 = [['G4', 2], ['E4', 2], ['E4', 2], ['D4', 1], ['E4', 1]]; // G2 E2 E2 DE
const V2 = [['G4', 2], ['G4', 2], ['A4', 2], ['G4', 1], ['A4', 1]]; // G2 G2 A2 GA
const V3 = [['B4', 2], ['B4', 2], ['B4', 1], ['A4', 1], ['G4', 1], ['A4', 1]]; // B2 B2 BAGA
const V4 = [['B4', 2], ['D4', 2], ['D4', 2], ['B4', 1], ['A4', 1]]; // B2 D2 D2 BA
const V7 = [['B4', 2], ['E5', 2], ['D5', 1], ['B4', 1], ['A4', 1], ['B4', 1]]; // B2 e2 dBAB
const V8 = [['G4', 2], ['E4', 2], ['E4', 3], ['B4', 1]]; // G2 E2 E3 B (2nd ending, into B part)
const C1 = [['D5', 1], ['B4', 1], ['D5', 1], ['E5', 1], ['D5', 3], ['B4', 1]]; // dBde d3 B
const C3 = [['C5', 2], ['B4', 2], ['A4', 2], ['G4', 1], ['A4', 1]]; // c2 B2 A2 GA
const END = [['G4', 2], ['E4', 2], ['E4', 2], ['B4', 1], ['A4', 1]]; // G2 E2 E2 BA (pickup to bar 1)

// Chords, two per bar (one per half bar).
export const CHORDS = {
  Em: { root: 'E2', arp: ['B2', 'E3', 'G3', 'B3'] },
  C: { root: 'C2', arp: ['G2', 'C3', 'E3', 'G3'] },
  G: { root: 'G2', arp: ['G2', 'D3', 'G3', 'B3'] },
  D: { root: 'D2', arp: ['A2', 'D3', 'F#3', 'A3'] },
  Am: { root: 'A2', arp: ['A2', 'E3', 'A3', 'C4'] },
};

const bar = (melody, chords) => ({ melody, chords });
export const SCORE = [
  // A: "Of all the money that e'er I had / I spent it in good company"
  bar(V1, ['Em', 'C']), bar(V2, ['G', 'D']), bar(V3, ['Em', 'C']), bar(V4, ['G', 'D']),
  // A: "And all the harm that e'er I've done / Alas it was to none but me"
  bar(V1, ['Em', 'C']), bar(V2, ['G', 'D']), bar(V7, ['Em', 'D']), bar(V8, ['C', 'Em']),
  // B: "And all I've done for want of wit / To memory now I can't recall"
  bar(C1, ['G', 'G']), bar(C1, ['G', 'D']), bar(C3, ['Am', 'G']), bar(V4, ['C', 'D']),
  // A: "So fill to me the parting glass / Good night and joy be with you all"
  bar(V1, ['Em', 'C']), bar(V2, ['G', 'D']), bar(V7, ['Em', 'D']), bar(END, ['C', 'Em']),
];

export const LENGTH_S = SCORE.length * EIGHTHS_PER_BAR * EIGHTH_S;

// Levels (linear, before the final normalise) and tone. These are the knobs.
// (round 1 values in brackets where round 2 changed them)
const LEAD = 0.6; // plucked melody [0.65]
const LEAD_DOUBLE = 0.35; // second lead string, LEAD_DETUNE_CENTS sharp (0 = single string)
const LEAD_DETUNE_CENTS = 5;
const LEAD_ATTACK_S = 0.012; // softer pluck onset [0.004]
const LEAD_T60_S = 3.5; // how slowly a lead string dies away [2.2]
const LEAD_OVERLAP_S = 0.35; // each lead note rings on this long under the next [0.04]
const LEAD_RING_S = 2.6; // longest a lead note may ring before it is damped [1.6]
const BELL = 0.05; // glassy sine an octave up on the held downbeat notes (0 = off) [new]
const ARP = 0.17; // plucked arpeggio, one note per eighth [0.2]
const BASS = 0.3; // plucked root on beats 1 and 3 [0.32]
const PAD = 0.05; // the chorused pad, now the bed of the track [0.025]
const PAD_ATTACK_S = 1.6; // pad swell in [0.6]
const PAD_RELEASE_S = 2.4; // pad swell out [0.9]
const PAD_DETUNE_CENTS = 7; // spread of the three pad voices (slow chorus) [4]
const PAD_AIR = 0.25; // airy octave-up layer inside the pad [new]
const DRONE = 0.02; // E2 + B2 under everything (0 to remove)
const THUMP = 0.05; // heartbeat-like low thump on beats 1 and 3 [0.22]
const SHAKER = 0.025; // brushed shaker on the off-beat eighths [0.1]
const HISS = 0.003; // tape hiss, a faint whisper [0.004]
const CRACKLE = 0.012; // vinyl crackle (sparse ticks) [0.05]
// Reverb (new in round 2): how much of each voice is sent into it, and the hall itself.
const LEAD_VERB = 0.35;
const ARP_VERB = 0.7;
const PAD_VERB = 0.9;
const BELL_VERB = 1;
const REVERB_MIX = 2.5; // overall wet level (0 = dry, as in round 1)
// Tail length (T60): 0.88 ~ 1.7 s, 0.92 ~ 2.5 s, 0.94 ~ 3.3 s, 0.95 ~ 4 s.
const REVERB_FEEDBACK = 0.94;
const REVERB_DAMP = 0.35; // how quickly the tail loses its top end
const WOW_MS = 0.5; // tape wow depth (pitch wobble); 0 = steady
const LOWPASS_HZ = 4000; // a touch brighter so it shimmers [2800]
const TAPE_DRIVE = 0.8; // soft saturation on the peaks; 0 = clean, higher = squashier [1.6]
const HUMANISE_S = 0.008; // random timing push/pull per note

// --- deterministic noise -----------------------------------------------------------------
function makeRng(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// --- Karplus-Strong plucked string -------------------------------------------------------
/**
 * One plucked string at `hz`, `seconds` long (floats, roughly -1..1).
 * `bright` (0..1) shapes the pluck noise (low = soft thumb on nylon), `t60` is how long the
 * fundamental takes to fall 60 dB, `position` is where along the string it is plucked.
 */
export function pluck(hz, seconds, { bright = 0.45, t60 = 2.5, position = 0.2, seed = 1 } = {}) {
  const n = Math.max(1, Math.ceil(seconds * RATE));
  const out = new Float32Array(n);
  const period = RATE / hz; // the loop must delay this many samples in total
  const L = Math.max(2, Math.floor(period - 0.55)); // integer delay line
  const d = period - 0.5 - L; // fractional rest, taken by an all-pass (the average gives 0.5)
  const C = (1 - d) / (1 + d);
  const g = 10 ** (-3 / (t60 * hz)); // per-pass loss for the chosen decay time

  // The pluck: noise, low-passed by `bright`, comb-filtered for the pluck position, no DC.
  const rng = makeRng(seed * 7919 + 13);
  const exc = new Float32Array(L);
  const k = 0.05 + 0.95 * bright;
  let lp = 0;
  for (let i = 0; i < L; i++) exc[i] = lp += k * (rng() * 2 - 1 - lp);
  const pos = Math.max(1, Math.round(position * L));
  const shaped = exc.map((v, i) => v - (i >= pos ? exc[i - pos] : 0));
  let mean = 0;
  for (const v of shaped) mean += v / L;
  let pk = 1e-9;
  for (let i = 0; i < L; i++) pk = Math.max(pk, Math.abs((shaped[i] -= mean)));
  const line = shaped.map((v) => v / pk);

  let idx = 0;
  let prev = 0;
  let apIn = 0;
  let apOut = 0;
  for (let i = 0; i < n; i++) {
    const x = line[idx];
    out[i] = x;
    const avg = 0.5 * (x + prev) * g;
    prev = x;
    const ap = C * avg + apIn - C * apOut;
    apIn = avg;
    apOut = ap;
    line[idx] = ap;
    idx = (idx + 1) % L;
  }
  return out;
}

/**
 * Add `src` onto the dry mix and the reverb send at sample s0, wrapping past the end back to
 * the start (the loop). `send` is how much of it goes into the reverb.
 */
function addWrapped(bus, s0, src, gain, send, envAt) {
  const { dry, wet } = bus;
  const len = dry.length;
  for (let i = 0; i < src.length; i++) {
    const j = (((s0 + i) % len) + len) % len;
    const v = gain * envAt(i) * src[i];
    dry[j] += v;
    wet[j] += send * v;
  }
}

const FADE_S = 0.25; // finger damping when a plucked note stops

function addPluck(bus, startS, hz, ringS, gain, send, opts, attackS = 0.004) {
  const src = pluck(hz, ringS + FADE_S, opts);
  const ringN = Math.round(ringS * RATE);
  const fadeN = Math.round(FADE_S * RATE);
  const atkN = Math.max(1, Math.round(attackS * RATE)); // a soft attack takes the click off
  addWrapped(bus, Math.round(startS * RATE), src, gain, send, (i) => {
    const a = i < atkN ? i / atkN : 1;
    return i < ringN ? a : a * Math.max(0, 1 - (i - ringN) / fadeN);
  });
}

/**
 * The pad: three voices a few cents apart, each drifting slowly in pitch (a slow chorus),
 * plus a quiet airy layer an octave up, swelling in and out over PAD_ATTACK_S / PAD_RELEASE_S.
 */
function addPad(bus, startS, durS, hz, gain, send) {
  const n = Math.round((durS + PAD_RELEASE_S) * RATE);
  const holdN = Math.round(durS * RATE);
  const src = new Float32Array(n);
  const voices = [
    { cents: -PAD_DETUNE_CENTS, lfo: 0.11, ph: 0.0 },
    { cents: 0, lfo: 0.15, ph: 0.33 },
    { cents: PAD_DETUNE_CENTS, lfo: 0.19, ph: 0.67 },
  ];
  for (const v of voices) {
    let phase = v.ph;
    let air = v.ph;
    for (let i = 0; i < n; i++) {
      const drift = 3 * Math.sin(2 * Math.PI * (v.lfo * (i / RATE) + v.ph)); // +/- 3 cents
      const f = hz * 2 ** ((v.cents + drift) / 1200);
      phase += f / RATE;
      air += (2 * f) / RATE;
      src[i] += (Math.sin(2 * Math.PI * phase) + PAD_AIR * Math.sin(2 * Math.PI * air)) / 3;
    }
  }
  const aN = Math.round(PAD_ATTACK_S * RATE);
  const rN = Math.round(PAD_RELEASE_S * RATE);
  addWrapped(bus, Math.round(startS * RATE), src, gain, send, (i) => {
    // raised-cosine swells are smoother than straight ramps
    const sw = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, i / aN));
    if (i < holdN) return sw;
    const r = Math.max(0, 1 - (i - holdN) / rN);
    return sw * (0.5 - 0.5 * Math.cos(Math.PI * r));
  });
}

/** A soft glass / bell tone: a sine plus a faint inharmonic shimmer, ringing away. */
function addBell(bus, startS, hz, gain, send) {
  const n = Math.round(2.5 * RATE);
  const src = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    src[i] =
      (Math.sin(2 * Math.PI * hz * t) * Math.exp(-t / 0.9) +
        0.12 * Math.sin(2 * Math.PI * hz * 2.76 * t) * Math.exp(-t / 0.3)) *
      Math.min(1, t / 0.008);
  }
  addWrapped(bus, Math.round(startS * RATE), src, gain, send, () => 1);
}

function addThump(bus, startS) {
  const n = Math.round(0.35 * RATE);
  const src = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    ph += (48 + 30 * Math.exp(-t * 30)) / RATE; // low and round, barely pitched
    src[i] = Math.sin(2 * Math.PI * ph) * Math.exp(-t * 11) * Math.min(1, t / 0.006);
  }
  addWrapped(bus, Math.round(startS * RATE), src, THUMP, 0, () => 1);
}

function addShaker(bus, startS, gain, rng) {
  const n = Math.round(0.12 * RATE);
  const src = new Float32Array(n);
  let prev = 0;
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const x = rng() * 2 - 1;
    const hp = x - prev; // keep the hiss, drop the rumble
    prev = x;
    lp += 0.5 * (hp - lp); // ...and round off the sizzle: a brush, not a hi-hat
    src[i] = lp * Math.min(1, t / 0.015) * Math.exp(-t * 35);
  }
  addWrapped(bus, Math.round(startS * RATE), src, gain, 0.3, () => 1);
}

/** Run a stateful filter over a looping buffer twice, so the start sees the end's state. */
function loopFilter(buf, step) {
  for (let i = 0; i < buf.length; i++) step(buf[i]);
  for (let i = 0; i < buf.length; i++) buf[i] = step(buf[i]);
}

function biquadLowpass(hz) {
  const w = (2 * Math.PI * hz) / RATE;
  const q = Math.SQRT1_2;
  const al = Math.sin(w) / (2 * q);
  const cw = Math.cos(w);
  const a0 = 1 + al;
  const b0 = (1 - cw) / 2 / a0;
  const b1 = (1 - cw) / a0;
  const a1 = (-2 * cw) / a0;
  const a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => {
    const y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}

function dcBlock(hz = 25) {
  const r = Math.exp((-2 * Math.PI * hz) / RATE);
  let x1 = 0, y1 = 0;
  return (x) => {
    const y = x - x1 + r * y1;
    x1 = x; y1 = y;
    return y;
  };
}

/**
 * A soft hall reverb (Freeverb-style, mono): a short pre-delay, 8 damped feedback combs in
 * parallel, then 4 all-passes in series. Input low frequencies are trimmed so it doesn't get
 * muddy, and the output is low-passed so the tail is soft, not fizzy. Returns a per-sample
 * step function, so it can run through loopFilter (tail wraps over the loop point).
 */
export function makeReverb({
  feedback = REVERB_FEEDBACK, damp = REVERB_DAMP, predelayS = 0.03, lowcutHz = 180, highcutHz = 5000,
} = {}) {
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((len) => ({
    buf: new Float32Array(len), i: 0, store: 0,
  }));
  const alls = [556, 441, 341, 225].map((len) => ({ buf: new Float32Array(len), i: 0 }));
  const pre = new Float32Array(Math.max(1, Math.round(predelayS * RATE)));
  let pi = 0;
  const hp = dcBlock(lowcutHz);
  const lp = biquadLowpass(highcutHz);
  return (x) => {
    const xin = pre[pi];
    pre[pi] = hp(x);
    pi = (pi + 1) % pre.length;
    let acc = 0;
    for (const c of combs) {
      const y = c.buf[c.i];
      c.store = y * (1 - damp) + c.store * damp;
      c.buf[c.i] = xin * 0.015 + c.store * feedback;
      c.i = (c.i + 1) % c.buf.length;
      acc += y;
    }
    for (const a of alls) {
      const b = a.buf[a.i];
      a.buf[a.i] = acc + b * 0.5;
      a.i = (a.i + 1) % a.buf.length;
      acc = b - acc;
    }
    return lp(acc);
  };
}

/** Every lead note in order, with its start (s), place in the bar and gap to the next. */
export function leadNotes() {
  const notes = [];
  SCORE.forEach((b, bi) => {
    let pos = 0;
    for (const [name, len] of b.melody) {
      notes.push({ name, start: (bi * EIGHTHS_PER_BAR + pos) * EIGHTH_S, len, pos });
      pos += len;
    }
  });
  notes.forEach((n, i) => {
    const next = notes[(i + 1) % notes.length];
    n.gap = i + 1 < notes.length ? next.start - n.start : LENGTH_S - n.start + next.start;
  });
  return notes;
}

/** The few lead notes that get a glassy bell an octave up: held notes on a bar's downbeat. */
export function bellNotes() {
  return leadNotes().filter((n) => n.len >= 3 || (n.pos === 0 && n.len >= 2));
}

/** Render the whole loop to floats (-1..1), peak at peakDb dBFS. */
export function render(peakDb = -3) {
  const len = Math.round(LENGTH_S * RATE);
  const bus = { dry: new Float32Array(len), wet: new Float32Array(len) };
  const out = bus.dry;
  const rng = makeRng(11);
  const jitter = () => (rng() * 2 - 1) * HUMANISE_S;
  const vel = () => 0.88 + 0.24 * rng();
  let seed = 1;

  // Lead: soft attack, long sustain; each note rings on a little under the next one.
  for (const n of leadNotes()) {
    const hz = freq(midi(n.name));
    const ring = Math.min(n.gap + LEAD_OVERLAP_S, LEAD_RING_S);
    const t = n.start + jitter();
    const v = vel();
    const opts = { bright: 0.42, t60: LEAD_T60_S, position: 0.18 };
    addPluck(bus, t, hz, ring, LEAD * v, LEAD_VERB, { ...opts, seed: seed++ }, LEAD_ATTACK_S);
    if (LEAD_DOUBLE > 0) {
      const hz2 = hz * 2 ** (LEAD_DETUNE_CENTS / 1200);
      addPluck(bus, t + 0.012, hz2, ring, LEAD_DOUBLE * v, LEAD_VERB,
        { ...opts, bright: 0.3, seed: seed++ }, LEAD_ATTACK_S);
    }
  }
  if (BELL > 0) {
    for (const n of bellNotes()) addBell(bus, n.start + 0.02, 2 * freq(midi(n.name)), BELL * vel(), BELL_VERB);
  }

  // Accompaniment, per half bar: bass (+ faint thump) on the downbeat, arpeggio in eighths.
  const ARP_ORDER = [0, 1, 3, 2];
  const halves = SCORE.flatMap((b) => b.chords);
  const HALF_S = 4 * EIGHTH_S;
  halves.forEach((name, h) => {
    const ch = CHORDS[name];
    const t0 = h * HALF_S;
    addPluck(bus, t0 + jitter() * 0.5, freq(midi(ch.root)), HALF_S * 0.95, BASS, 0.15, {
      bright: 0.15, t60: 3, position: 0.25, seed: seed++,
    });
    if (THUMP > 0) addThump(bus, t0);
    for (let e = 0; e < 4; e++) {
      const te = t0 + e * EIGHTH_S;
      const note = ch.arp[ARP_ORDER[e]];
      addPluck(bus, te + jitter(), freq(midi(note)), 4 * EIGHTH_S, ARP * vel() * (e === 0 ? 1 : 0.8), ARP_VERB, {
        bright: 0.25, t60: 2.2, position: 0.22, seed: seed++,
      }, 0.008);
      if (SHAKER > 0) addShaker(bus, te + EIGHTH_S / 2 + jitter() * 0.5, SHAKER * (e % 2 ? 1 : 0.6), rng);
    }
  });

  // Pad: one swell per run of the same chord (a run may wrap past the loop point).
  const runs = [];
  halves.forEach((name, h) => {
    const last = runs[runs.length - 1];
    if (last && last.name === name) last.halves++;
    else runs.push({ name, start: h, halves: 1 });
  });
  if (runs.length > 1 && runs[0].name === runs[runs.length - 1].name) {
    runs[runs.length - 1].halves += runs.shift().halves;
  }
  for (const r of runs) {
    for (const note of CHORDS[r.name].arp.slice(1)) {
      addPad(bus, r.start * HALF_S, r.halves * HALF_S, freq(midi(note)) * 2, PAD, PAD_VERB);
    }
  }

  // Drone: E2 + B2, tuned to a whole number of cycles per loop so it never jumps.
  for (const [name, lvl] of [['E2', 1], ['B2', 0.6]]) {
    const cyc = Math.round(freq(midi(name)) * LENGTH_S);
    for (let i = 0; i < len; i++) {
      const v = DRONE * lvl * Math.sin((2 * Math.PI * cyc * i) / len);
      out[i] += v;
      bus.wet[i] += 0.4 * v;
    }
  }

  // The reverb: the send bus through the hall, its tail wrapped over the loop point.
  loopFilter(bus.wet, makeReverb());
  for (let i = 0; i < len; i++) out[i] += REVERB_MIX * bus.wet[i];

  // Tape hiss (gently pinked) and the odd vinyl tick, on the dry side only.
  let pinkA = 0;
  for (let i = 0; i < len; i++) {
    pinkA += 0.08 * (rng() * 2 - 1 - pinkA);
    out[i] += HISS * 4 * pinkA;
    if (rng() < 2.5 / RATE) out[i] += CRACKLE * (rng() * 2 - 1);
  }

  // Tape wow: a slowly wobbling read position, a whole number of wobbles per loop.
  if (WOW_MS > 0) {
    const src = Float32Array.from(out);
    const cycles = Math.max(1, Math.round(LENGTH_S * 0.4));
    const depth = (WOW_MS / 1000) * RATE;
    for (let i = 0; i < len; i++) {
      const p = i - depth * (1 + Math.sin((2 * Math.PI * cycles * i) / len));
      const f = Math.floor(p);
      const fr = p - f;
      const a = src[((f % len) + len) % len];
      const b = src[(((f + 1) % len) + len) % len];
      out[i] = a + fr * (b - a);
    }
  }

  // Gentle tape saturation: rounds off the pluck peaks so the loop sits warmer and fuller.
  if (TAPE_DRIVE > 0) {
    let pk0 = 0;
    for (const v of out) pk0 = Math.max(pk0, Math.abs(v));
    const norm = Math.tanh(TAPE_DRIVE);
    for (let i = 0; i < len; i++) out[i] = Math.tanh((TAPE_DRIVE * out[i]) / pk0) / norm;
  }

  loopFilter(out, biquadLowpass(LOWPASS_HZ));
  loopFilter(out, dcBlock());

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
  const dest = path.join(ROOT, 'public/assets/audio/parting-glass.m4a');
  await mkdir(path.dirname(dest), { recursive: true });
  const tmp = await mkdtemp(path.join(tmpdir(), 'bb-music-chill-'));
  try {
    const wavPath = path.join(tmp, 'parting-glass.wav');
    await writeFile(wavPath, wav16(render()));
    if (process.argv.includes('--wav')) {
      const keep = path.join(ROOT, 'raw-sounds', 'parting-glass-preview.wav');
      await mkdir(path.dirname(keep), { recursive: true });
      execFileSync('cp', [wavPath, keep]);
      console.log(`Preview WAV: ${path.relative(ROOT, keep)}`);
    }
    execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '64000', wavPath, dest]);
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
