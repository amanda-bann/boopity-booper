import { describe, it, expect } from 'vitest';
import { pitchSpreadCents, detuneCents, burstCount, shakeAngle, randomTilt } from '../src/fx/juice.js';
import * as C from '../src/config.js';

describe('detuneCents', () => {
  it('±8% is about ±133 cents', () => {
    expect(pitchSpreadCents(0.08)).toBeCloseTo(133.2, 0);
  });
  it('stays within ±spread at streak level 1', () => {
    const spread = pitchSpreadCents();
    expect(detuneCents(1, { rng: () => 0 })).toBeCloseTo(-spread);
    expect(detuneCents(1, { rng: () => 0.5 })).toBeCloseTo(0);
    expect(detuneCents(1, { rng: () => 0.999999 })).toBeCloseTo(spread, 2);
  });
  it('rises one step per streak level, capped at the streak cap', () => {
    const mid = () => 0.5;
    expect(detuneCents(2, { rng: mid })).toBeCloseTo(C.STREAK_PITCH_CENTS);
    expect(detuneCents(5, { rng: mid })).toBeCloseTo(4 * C.STREAK_PITCH_CENTS);
    expect(detuneCents(9, { rng: mid })).toBeCloseTo((C.STREAK_CAP - 1) * C.STREAK_PITCH_CENTS);
    expect(detuneCents(0, { rng: mid })).toBeCloseTo(0);
  });
});

describe('burstCount', () => {
  it('grows from 6 to 10 over a streak of 5 and then holds', () => {
    expect([1, 2, 3, 4, 5, 6, 20].map((l) => burstCount(l))).toEqual([6, 7, 8, 9, 10, 10, 10]);
  });
  it('is small and flat under reduced motion', () => {
    expect(burstCount(1, true)).toBe(C.BURST_REDUCED_MOTION);
    expect(burstCount(5, true)).toBe(C.BURST_REDUCED_MOTION);
    expect(C.BURST_REDUCED_MOTION).toBeLessThan(C.BURST_BASE);
  });
});

describe('shakeAngle', () => {
  it('starts and ends at rest and never exceeds the amplitude', () => {
    expect(shakeAngle(0, 10, 4)).toBeCloseTo(0);
    expect(shakeAngle(1, 10, 4)).toBeCloseTo(0);
    for (let t = 0; t <= 1; t += 0.01) expect(Math.abs(shakeAngle(t, 10, 4))).toBeLessThanOrEqual(10);
  });
  it('actually wiggles both ways', () => {
    const vals = Array.from({ length: 101 }, (_, i) => shakeAngle(i / 100, 10, 4));
    expect(Math.max(...vals)).toBeGreaterThan(3);
    expect(Math.min(...vals)).toBeLessThan(-3);
  });
});

describe('randomTilt', () => {
  it('is within ±max and readable', () => {
    for (const r of [0, 0.25, 0.49, 0.5, 0.75, 0.999]) {
      const t = randomTilt(8, () => r);
      expect(Math.abs(t)).toBeLessThanOrEqual(8);
      expect(Math.abs(t)).toBeGreaterThanOrEqual(8 / 3 - 1e-9);
    }
    expect(randomTilt(0)).toBe(0);
  });
});

describe('effect timing budget', () => {
  it('every effect finishes within 400 ms, except the rare sneeze', () => {
    expect(C.SQUASH_IN_MS + C.SPRING_BACK_MS).toBeLessThanOrEqual(400);
    expect(C.WORD_POP_MS).toBeLessThanOrEqual(400);
    expect(C.PARTICLE_LIFESPAN_MS).toBeLessThanOrEqual(400);
    expect(C.MISS_RING_MS).toBeLessThanOrEqual(400);
    expect(C.HIT_STOP_MS).toBeLessThanOrEqual(400);
  });

  it('the sneeze stands out but stays short: shake within the pause, all over in about a second', () => {
    expect(C.SNEEZE_SHAKE_MS).toBeLessThanOrEqual(C.SNEEZE_PAUSE_MS);
    expect(C.SNEEZE_PAUSE_MS).toBeLessThanOrEqual(1000);
    expect(C.SNEEZE_WORD_MS).toBeLessThanOrEqual(1200);
  });
});
