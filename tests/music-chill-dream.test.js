// npm run music:dream (scripts/music-chill-dream.mjs): Satie's Gymnopédie No. 1 as dream pop.
// Checks the transcription against the Mutopia source (every bar adds up, the tune, the
// famous Gmaj7 / Dmaj7 sway, Satie's naturals), the lift (tempo), the render (level, loop
// seam) and the shipped file.
import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SCORE, BEATS_PER_BAR, BPM, LENGTH_S, RATE, BASS_PATTERN, midi, melodyNotes, snareSample, render,
} from '../scripts/music-chill-dream.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const names = (bar) => bar.melody.map(([n]) => n);
const rms = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);

describe('the score (Mutopia #37, bars 1-39 with the first-time ending)', () => {
  it('is 39 bars of 3/4, every bar exactly 3 beats', () => {
    expect(SCORE).toHaveLength(39);
    SCORE.forEach((bar, i) => {
      expect(bar.melody.reduce((n, [, beats]) => n + beats, 0), `bar ${i + 1}`).toBe(BEATS_PER_BAR);
    });
  });

  it('every note name parses', () => {
    for (const bar of SCORE) {
      for (const [n] of bar.melody) if (n !== 'r') expect(() => midi(n)).not.toThrow();
      for (const n of [bar.bass, ...bar.chord, ...bar.colour]) expect(() => midi(n)).not.toThrow();
    }
  });

  it('opens with 4 bars of the sway: G bass + B D F#, then D bass + A C# F#', () => {
    for (let i = 0; i < 16; i++) {
      expect(SCORE[i].bass).toBe(i % 2 ? 'D2' : 'G2');
      expect(SCORE[i].chord).toEqual(i % 2 ? ['A3', 'C#4', 'F#4'] : ['B3', 'D4', 'F#4']);
    }
    for (let i = 0; i < 4; i++) expect(names(SCORE[i])).toEqual(['r']);
  });

  it('has the tune: (rest) F# A | G F# C# | B C# D | A | F#, held', () => {
    expect(names(SCORE[4])).toEqual(['r', 'F#5', 'A5']);
    expect(names(SCORE[5])).toEqual(['G5', 'F#5', 'C#5']);
    expect(names(SCORE[6])).toEqual(['B4', 'C#5', 'D5']);
    expect(SCORE[7].melody).toEqual([['A4', 3]]);
    // the second phrase starts the same way
    for (let i = 4; i < 8; i++) expect(SCORE[i + 8].melody).toEqual(SCORE[i].melody);
  });

  it('keeps Satie\'s C and F naturals in the middle section', () => {
    expect(names(SCORE[21])).toEqual(['A4', 'B4', 'C5']);
    expect(names(SCORE[26])).toEqual(['E5', 'F5', 'G5']);
    expect(names(SCORE[27])).toEqual(['A5', 'C5', 'D5']);
  });

  it('joins tied notes: the long F#4 is 4 bars, the E4 3 bars, the D5s 5 beats', () => {
    const long = melodyNotes().filter((n) => n.beats > 3).map((n) => [n.name, n.beats]);
    expect(long).toEqual([['F#4', 12], ['E4', 9], ['D5', 5], ['D5', 5]]);
  });

  it('ends on D major, which leads back into bar 1 (G): a natural loop', () => {
    const last = SCORE[38];
    expect(last.bass).toBe('D2');
    expect(last.chord.map((n) => n.replace(/\d/, ''))).toEqual(['A', 'D', 'F#', 'A', 'D']);
    expect(SCORE[0].bass).toBe('G2');
  });

  it('keeps the melody in range and the bass low', () => {
    for (const bar of SCORE) {
      for (const [n] of bar.melody) {
        if (n === 'r') continue;
        expect(midi(n)).toBeGreaterThanOrEqual(midi('E4'));
        expect(midi(n)).toBeLessThanOrEqual(midi('A5'));
      }
      expect(midi(bar.bass)).toBeLessThan(midi('C3'));
    }
  });

  it('the bass pattern fills each bar of 6 eighths', () => {
    const end = Math.max(...BASS_PATTERN.map(([s, , l]) => s + l));
    expect(end).toBe(6);
  });
});

describe('the lift (Amanda: chill, not sleepy, not sad)', () => {
  it('is quicker than Satie\'s "Lent": 92-100 bpm, and the stated length', () => {
    expect(BPM).toBeGreaterThanOrEqual(92);
    expect(BPM).toBeLessThanOrEqual(100);
    expect(LENGTH_S).toBeCloseTo((39 * 3 * 60) / BPM);
    expect(LENGTH_S).toBeGreaterThan(45);
    expect(LENGTH_S).toBeLessThan(75);
  });

  it('the snare\'s room is gated: loud at first, silent after ~0.2 s', () => {
    const s = snareSample();
    expect(rms(s.subarray(0, 0.1 * RATE))).toBeGreaterThan(0.05);
    expect(rms(s.subarray(0.2 * RATE))).toBeLessThan(1e-6);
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
      expect(rms(out.subarray(i, i + win)), `at ${(i / RATE).toFixed(1)} s`).toBeGreaterThan(0.02);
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
    const end = rms(out.subarray(n - RATE, n));
    const start = rms(out.subarray(0, RATE));
    expect(end / start).toBeGreaterThan(0.5);
    expect(end / start).toBeLessThan(2);
  });

  it('is a bit softer than the Sprint track at the same peak', async () => {
    const sprint = (await import('../scripts/music.mjs')).render(-3);
    expect(rms(out)).toBeLessThan(rms(sprint));
  });
});

describe('the shipped track', () => {
  it('exists and is small enough (< 600 KB)', () => {
    const file = path.join(ROOT, 'public/assets/audio/gymnopedie.m4a');
    expect(existsSync(file)).toBe(true);
    expect(statSync(file).size).toBeLessThan(600_000);
  });
});
