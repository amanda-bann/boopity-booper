// npm run music (scripts/music.mjs): the Mountain King chiptune. Checks the transcription
// (every bar adds up, notes in a sensible range), the render, and the shipped file.
import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCORE, EIGHTHS_PER_BAR, LENGTH_S, RATE, midi, freq, render } from '../scripts/music.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('note names', () => {
  it('maps names to MIDI numbers, sharps and double sharps included', () => {
    expect(midi('C4')).toBe(60);
    expect(midi('A4')).toBe(69);
    expect(midi('B3')).toBe(59);
    expect(midi('E#4')).toBe(midi('F4'));
    expect(midi('B#4')).toBe(midi('C5'));
    expect(midi('F##4')).toBe(midi('G4'));
    expect(freq(69)).toBeCloseTo(440);
    expect(() => midi('H2')).toThrow();
  });
});

describe('the score', () => {
  it('is 16 bars, and every bar is exactly 8 eighth notes', () => {
    expect(SCORE).toHaveLength(16);
    SCORE.forEach((bar, i) => {
      expect(bar.melody.reduce((n, [, len]) => n + len, 0), `bar ${i + 1}`).toBe(EIGHTHS_PER_BAR);
    });
  });

  it('opens with the famous run: B C# D E F# D F#', () => {
    expect(SCORE[0].melody.map(([n]) => n)).toEqual(['B3', 'C#4', 'D4', 'E4', 'F#4', 'D4', 'F#4']);
  });

  it('the second half is the first half a fifth (7 semitones) higher', () => {
    for (let b = 0; b < 4; b++) {
      const low = SCORE[b].melody.map(([n]) => midi(n));
      const high = SCORE[b + 8].melody.map(([n]) => midi(n));
      expect(high).toEqual(low.map((n) => n + 7));
    }
  });

  it('keeps every note in a comfortable range', () => {
    for (const bar of SCORE) {
      for (const [n] of bar.melody) expect(midi(n)).toBeGreaterThanOrEqual(midi('B3'));
      for (const [n] of bar.melody) expect(midi(n)).toBeLessThanOrEqual(midi('F#5'));
      for (const n of bar.bass) expect(midi(n)).toBeLessThan(midi('C4'));
    }
  });

  it('is 32 s long at 120 bpm (a round at up to 1.5x plays it about once)', () => {
    expect(LENGTH_S).toBeCloseTo(32);
  });
});

describe('render', () => {
  const out = render(-3);
  it('is the right length, never clips, and peaks at the target', () => {
    expect(out.length).toBe(Math.ceil(LENGTH_S * RATE));
    let pk = 0;
    for (const v of out) pk = Math.max(pk, Math.abs(v));
    expect(20 * Math.log10(pk)).toBeCloseTo(-3, 3);
  });
  it('is not silent anywhere for long (no gaps in the loop)', () => {
    const win = RATE / 2;
    for (let i = 0; i + win <= out.length; i += win) {
      let s = 0;
      for (let j = i; j < i + win; j++) s += out[j] * out[j];
      expect(Math.sqrt(s / win), `at ${(i / RATE).toFixed(1)} s`).toBeGreaterThan(0.01);
    }
  });
});

describe('the shipped track', () => {
  it('is set as the Sprint music and small enough for the first load', async () => {
    const { MUSIC_SRC } = await import('../src/config.js');
    expect(MUSIC_SRC).toBe('assets/audio/mountain-king.m4a');
    const file = path.join(ROOT, 'public', MUSIC_SRC);
    expect(existsSync(file)).toBe(true);
    expect(statSync(file).size).toBeLessThan(600_000);
  });
});

describe('the softer lead (Amanda: "a little bleepy")', () => {
  it('is mostly triangle: rounder than a pure square wave', async () => {
    const { softLead } = await import('../scripts/music.mjs');
    // A pure square spends all its time at +/-1; the soft lead spends most of it in between.
    const xs = Array.from({ length: 1000 }, (_, i) => Math.abs(softLead(i / 1000)));
    expect(xs.filter((x) => x > 0.95).length).toBeLessThan(100);
    expect(Math.max(...xs)).toBeLessThanOrEqual(1);
  });
  it('music is quieter than before (0.45 -> 0.32)', async () => {
    const { MUSIC_VOLUME } = await import('../src/config.js');
    expect(MUSIC_VOLUME).toBeCloseTo(0.32);
  });
});
