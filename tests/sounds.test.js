// npm run sounds (scripts/sounds.mjs): trimming, fades and levels for Amanda's recordings,
// plus checks on the processed files the game ships.
import { describe, it, expect } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findSound, fade, normalise, processSound, readWav16, writeWav16, envelopeDb, TARGETS, GAME_SOUNDS } from '../scripts/sounds.mjs';
import { existsSync } from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RATE = 44100;

/** silenceS of near-silence, a toneS 440 Hz tone at amp, then silenceS more. */
function padded(silenceS, toneS, amp = 0.8) {
  const s = Math.round(silenceS * RATE);
  const t = Math.round(toneS * RATE);
  const out = new Float32Array(s * 2 + t);
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < out.length; i++) out[i] = rand() * 1e-4; // room hiss (seeded, so tests repeat)
  for (let i = 0; i < t; i++) out[s + i] = amp * Math.sin((2 * Math.PI * 440 * i) / RATE);
  return { out, s, t };
}

const peakDb = (x) => 20 * Math.log10(x.reduce((m, v) => Math.max(m, Math.abs(v)), 0));

describe('sound processing', () => {
  it('trims leading silence to within a few ms, so a boop sounds at once', () => {
    const { out, s } = padded(0.3, 0.2);
    const [start] = findSound(out);
    expect(start).toBeLessThanOrEqual(s);
    expect(s - start).toBeLessThan(RATE * 0.02);
  });

  it('trims trailing silence but keeps a short tail', () => {
    const { out, s, t } = padded(0.3, 0.2);
    const [, end] = findSound(out);
    expect(end).toBeGreaterThanOrEqual(s + t);
    expect(end - (s + t)).toBeLessThan(RATE * 0.1);
  });

  it('keeps a quiet gap inside the sound (the pause between "ah" and "choo")', () => {
    const { out: a } = padded(0.2, 0.15);
    const both = new Float32Array(a.length * 2);
    both.set(a, 0);
    both.set(a, a.length);
    const [start, end] = findSound(both);
    expect(end - start).toBeGreaterThan(RATE * 0.5); // both bursts, not just the first
  });

  it('fades the ends to silence (no clicks at the cuts)', () => {
    const x = fade(new Float32Array(RATE).fill(0.5));
    expect(x[0]).toBe(0);
    expect(Math.abs(x[x.length - 1])).toBeLessThan(1e-3);
    expect(x[RATE / 2]).toBe(0.5);
  });

  it('sets the peak to the target level', () => {
    expect(peakDb(normalise(Float32Array.from([0.1, -0.2, 0.05]), -3))).toBeCloseTo(-3, 5);
    expect(normalise(new Float32Array(4), -3).every((v) => v === 0)).toBe(true);
  });

  it('the whole chain: shorter, faded, at the target peak', () => {
    const { out } = padded(0.4, 0.3);
    const y = processSound(out, -1);
    expect(y.length).toBeLessThan(out.length * 0.6);
    expect(peakDb(y)).toBeCloseTo(-1, 5);
    expect(Math.abs(y[0])).toBe(0); // abs: a faded negative sample is -0
  });

  it('WAV write then read round-trips', () => {
    const x = Float32Array.from({ length: 500 }, (_, i) => Math.sin(i / 10) * 0.7);
    const back = readWav16(writeWav16(x));
    expect(back.length).toBe(500);
    back.forEach((v, i) => expect(Math.abs(v - x[i])).toBeLessThan(1e-4));
  });

  it('the sneeze is the loudest sound', () => {
    expect(TARGETS.sneeze).toBeGreaterThan(TARGETS.boop);
  });
});

describe.each(GAME_SOUNDS)('shipped sound: %s.wav', (name) => {
  const file = path.join(ROOT, 'public/assets/audio', `${name}.wav`);
  const buf = readFileSync(file);

  it('is a small mono 16-bit 44.1 kHz WAV', () => {
    expect(buf.toString('ascii', 0, 4)).toBe('RIFF');
    expect(buf.readUInt16LE(22)).toBe(1); // mono
    expect(buf.readUInt32LE(24)).toBe(RATE);
    expect(buf.readUInt16LE(34)).toBe(16);
    expect(statSync(file).size).toBeLessThan(150_000);
  });

  it('starts sounding within 40 ms and never clips', () => {
    const x = readWav16(buf);
    const env = envelopeDb(x);
    const loudest = Math.max(...env);
    expect(env.findIndex((d) => d > loudest - 20) * 10).toBeLessThanOrEqual(40);
    expect(peakDb(x)).toBeLessThanOrEqual(-0.9);
  });
});

describe('only the sounds the game plays ship', () => {
  it('the game sounds are the boop and the sneeze', () => expect(GAME_SOUNDS).toEqual(['boop', 'sneeze']));
  it('no huff.wav in public/ (it is out for now)', () => {
    expect(existsSync(path.join(ROOT, 'public/assets/audio/huff.wav'))).toBe(false);
  });
});
