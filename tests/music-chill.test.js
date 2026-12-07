// npm run music:chill (scripts/music-chill.mjs): the lo-fi "Parting Glass" for Chill mode.
// Checks the transcription (every bar adds up, the tune matches the reference, notes in a
// sensible range), the plucked string, the round 2 reverb and bell, the render (level, loop
// seam), and the shipped file.
import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SCORE, CHORDS, EIGHTHS_PER_BAR, EIGHTH_S, BPM, LENGTH_S, RATE, midi, freq, pluck, render, leadNotes,
  bellNotes, makeReverb,
} from '../scripts/music-chill.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const names = (bar) => bar.melody.map(([n]) => n);
const rms = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);

describe('the score', () => {
  it('is 16 bars of 4/4, every bar exactly 8 eighth notes', () => {
    expect(SCORE).toHaveLength(16);
    SCORE.forEach((bar, i) => {
      expect(bar.melody.reduce((n, [, len]) => n + len, 0), `bar ${i + 1}`).toBe(EIGHTHS_PER_BAR);
    });
  });

  it('every note name parses', () => {
    for (const bar of SCORE) for (const [n] of bar.melody) expect(() => midi(n)).not.toThrow();
    for (const c of Object.values(CHORDS)) for (const n of [c.root, ...c.arp]) expect(() => midi(n)).not.toThrow();
  });

  it('opens with "Of all the money": G2 E2 E2 DE | G2 G2 A2 GA (thesession.org #34291)', () => {
    expect(SCORE[0].melody).toEqual([['G4', 2], ['E4', 2], ['E4', 2], ['D4', 1], ['E4', 1]]);
    expect(names(SCORE[1])).toEqual(['G4', 'G4', 'A4', 'G4', 'A4']);
  });

  it('has the A A B A shape: bars 5-6 and 13-14 repeat the opening, 15 repeats 7', () => {
    expect(SCORE[4].melody).toEqual(SCORE[0].melody);
    expect(SCORE[12].melody).toEqual(SCORE[0].melody);
    expect(SCORE[13].melody).toEqual(SCORE[1].melody);
    expect(SCORE[14].melody).toEqual(SCORE[6].melody);
  });

  it('the B part climbs to the high D: dBde d3 B', () => {
    expect(names(SCORE[8])).toEqual(['D5', 'B4', 'D5', 'E5', 'D5', 'B4']);
    expect(SCORE[9].melody).toEqual(SCORE[8].melody);
  });

  it('ends on the B-A pickup back into bar 1, so the loop sounds like the next verse', () => {
    expect(names(SCORE[15]).slice(-2)).toEqual(['B4', 'A4']);
    expect(names(SCORE[3]).slice(-2)).toEqual(['B4', 'A4']); // same pickup as into bar 5
  });

  it('keeps the tune in a comfortable range and the chords below it', () => {
    for (const bar of SCORE) {
      for (const [n] of bar.melody) {
        expect(midi(n)).toBeGreaterThanOrEqual(midi('D4'));
        expect(midi(n)).toBeLessThanOrEqual(midi('E5'));
      }
      expect(bar.chords).toHaveLength(2);
      for (const c of bar.chords) {
        expect(CHORDS[c], c).toBeDefined();
        expect(midi(CHORDS[c].root)).toBeLessThan(midi('C3'));
        for (const n of CHORDS[c].arp) expect(midi(n)).toBeLessThanOrEqual(midi('C4'));
      }
    }
  });

  it('starts and ends on E minor, the home key', () => {
    expect(SCORE[0].chords[0]).toBe('Em');
    expect(SCORE[15].chords[1]).toBe('Em');
  });

  it('is slow (70-80 bpm) and the stated length: 16 bars x 4 beats at 72 bpm = 53.3 s', () => {
    expect(BPM).toBeGreaterThanOrEqual(70);
    expect(BPM).toBeLessThanOrEqual(80);
    expect(LENGTH_S).toBeCloseTo((16 * 4 * 60) / BPM);
    expect(LENGTH_S).toBeCloseTo(53.333, 2);
    expect(LENGTH_S).toBeGreaterThan(45);
    expect(LENGTH_S).toBeLessThan(75);
  });

  it('lead notes are in order and the last note rings over the loop into the first', () => {
    const notes = leadNotes();
    for (let i = 1; i < notes.length; i++) expect(notes[i].start).toBeGreaterThan(notes[i - 1].start);
    const last = notes[notes.length - 1];
    expect(last.gap).toBeCloseTo(EIGHTH_S); // the final A is an eighth before bar 1
  });
});

describe('the plucked string (Karplus-Strong)', () => {
  /** Pitch by autocorrelation, refined between lags. */
  function pitch(x) {
    const corr = (l) => {
      let c = 0;
      for (let i = 2000; i < 12000; i++) c += x[i] * x[i + l];
      return c;
    };
    let best = -Infinity;
    let lag = 0;
    for (let l = 30; l < 1200; l++) {
      const c = corr(l);
      if (c > best) [best, lag] = [c, l];
    }
    const [a, b, c] = [corr(lag - 1), best, corr(lag + 1)];
    return RATE / (lag + (0.5 * (a - c)) / (a - 2 * b + c));
  }

  it('is in tune (within 3 cents) across the range used', () => {
    for (const n of ['E2', 'A2', 'G3', 'D4', 'G4', 'E5']) {
      const want = freq(midi(n));
      const got = pitch(pluck(want, 0.5));
      expect(Math.abs(1200 * Math.log2(got / want)), n).toBeLessThan(3);
    }
  });

  it('dies away like a string, and is the same every time (seeded)', () => {
    const x = pluck(196, 2);
    expect(rms(x.slice(RATE * 1.5, RATE * 2))).toBeLessThan(rms(x.slice(0, RATE / 2)) / 3);
    expect(pluck(196, 0.2)).toEqual(pluck(196, 0.2));
  });
});

describe('render', () => {
  const out = render(-3);

  it('is the right length, never clips, and peaks at -3 dBFS', () => {
    expect(out.length).toBe(Math.round(LENGTH_S * RATE));
    let pk = 0;
    for (const v of out) pk = Math.max(pk, Math.abs(v));
    expect(20 * Math.log10(pk)).toBeCloseTo(-3, 3);
  });

  it('has no DC offset', () => {
    expect(Math.abs(out.reduce((s, v) => s + v, 0) / out.length)).toBeLessThan(1e-3);
  });

  it('is not silent anywhere for long (no gaps in the loop)', () => {
    const win = RATE / 2;
    for (let i = 0; i + win <= out.length; i += win) {
      expect(rms(out.subarray(i, i + win)), `at ${(i / RATE).toFixed(1)} s`).toBeGreaterThan(0.01);
    }
  });

  it('loops without a click: the seam is no bigger a step than its neighbours', () => {
    const n = out.length;
    const seam = Math.abs(out[0] - out[n - 1]);
    let near = 0;
    for (let i = 1; i < 32; i++) {
      near = Math.max(near, Math.abs(out[i] - out[i - 1]), Math.abs(out[n - i] - out[n - i - 1]));
    }
    expect(seam).toBeLessThanOrEqual(near * 1.5);
    // and the level either side of the seam is in the same ballpark
    const end = rms(out.subarray(n - RATE, n));
    const start = rms(out.subarray(0, RATE));
    expect(end / start).toBeGreaterThan(0.4);
    expect(end / start).toBeLessThan(2.5);
  });

  it('is softer than the Sprint track at the same peak', async () => {
    const sprint = (await import('../scripts/music.mjs')).render(-3);
    expect(rms(out)).toBeLessThan(rms(sprint));
  });
});

describe('the shipped track', () => {
  it('exists and is small enough (< 600 KB)', () => {
    const file = path.join(ROOT, 'public/assets/audio/parting-glass.m4a');
    expect(existsSync(file)).toBe(true);
    expect(statSync(file).size).toBeLessThan(600_000);
  });
});

describe('round 2: more ethereal (reverb and bell)', () => {
  it('the reverb has a long, soft tail that still dies away (stable)', () => {
    const step = makeReverb();
    const y = new Float32Array(RATE * 8);
    for (let i = 0; i < y.length; i++) y[i] = step(i === 0 ? 1 : 0);
    const early = rms(y.subarray(0, RATE / 2));
    const at2s = rms(y.subarray(2 * RATE, 2.5 * RATE));
    const at7s = rms(y.subarray(7 * RATE, 8 * RATE));
    expect(at2s / early).toBeGreaterThan(10 ** (-45 / 20)); // still ringing at 2 s (~3 s tail)
    expect(at7s / early).toBeLessThan(10 ** (-80 / 20)); // gone by 7 s, never builds up
  });

  it('the bell is sparse: held downbeat notes only, at most a quarter of the tune', () => {
    const lead = leadNotes();
    const bells = bellNotes();
    expect(bells.length).toBeGreaterThanOrEqual(8);
    expect(bells.length).toBeLessThanOrEqual(lead.length / 4);
    for (const n of bells) expect(n.len >= 3 || n.pos === 0).toBe(true);
  });
});
