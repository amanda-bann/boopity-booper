import { describe, it, expect } from 'vitest';
import { RoundState, Streak, sneezeSpacing } from '../src/logic/round.js';

describe('RoundState', () => {
  it('starts at 30 with score 0', () => {
    const r = new RoundState();
    expect(r.displaySeconds).toBe(30);
    expect(r.score).toBe(0);
  });
  it('counts down in whole seconds and ends at 0', () => {
    const r = new RoundState();
    expect(r.tick(0.5)).toBe(false);
    expect(r.displaySeconds).toBe(30);
    r.tick(0.5);
    expect(r.displaySeconds).toBe(29);
    expect(r.tick(29)).toBe(true);
    expect(r.ended).toBe(true);
    expect(r.displaySeconds).toBe(0);
    expect(r.tick(1)).toBe(false); // ends only once
  });
  it('each boop adds exactly 1', () => {
    const r = new RoundState();
    r.boop();
    r.boop();
    expect(r.score).toBe(2);
  });
  it('a miss never changes the score or ends the round', () => {
    const r = new RoundState();
    r.boop();
    r.miss();
    r.miss();
    expect(r.score).toBe(1);
    expect(r.ended).toBe(false);
  });
  it('ignores taps after the round ends', () => {
    const r = new RoundState();
    r.boop();
    r.tick(30);
    expect(r.boop()).toBeNull();
    expect(r.miss()).toBe(false);
    expect(r.score).toBe(1);
  });
});

describe('streak', () => {
  it('a streak of 5 reaches the cap and the score is exactly 5', () => {
    const r = new RoundState({ streakCap: 5 });
    const levels = [1, 2, 3, 4, 5].map(() => r.boop());
    expect(levels).toEqual([1, 2, 3, 4, 5]);
    expect(r.score).toBe(5);
  });
  it('caps at 5 and never changes scoring', () => {
    const r = new RoundState({ streakCap: 5 });
    const levels = Array.from({ length: 9 }, () => r.boop());
    expect(levels.at(-1)).toBe(5);
    expect(r.score).toBe(9);
  });
  it('a miss resets to the base level', () => {
    const r = new RoundState();
    r.boop(); r.boop(); r.boop();
    r.miss();
    expect(r.boop()).toBe(1);
    expect(r.score).toBe(4);
  });
  it('a new round starts with no streak', () => {
    expect(new RoundState().streak.count).toBe(0);
  });
  it('Streak has no notion of score', () => {
    const s = new Streak(5);
    s.hit();
    expect(Object.keys(s)).not.toContain('score');
  });
});

describe('sneezeSpacing (a sneeze every 9-13 boops, never early or back to back)', () => {
  const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const run = (sp, boops) => Array.from({ length: boops }, () => sp.boop());

  it('never sneezes before the minimum, and always by the maximum', () => {
    for (let seed = 1; seed < 200; seed++) {
      const first = run(sneezeSpacing({ min: 9, max: 13, rng: seeded(seed) }), 13).indexOf(true) + 1;
      expect(first).toBeGreaterThanOrEqual(9);
      expect(first).toBeLessThanOrEqual(13);
    }
  });

  it('every gap between sneezes is 9 to 13 boops, and they average about 11', () => {
    const hits = run(sneezeSpacing({ min: 9, max: 13, rng: seeded(7) }), 11_000);
    const at = hits.flatMap((h, i) => (h ? [i] : []));
    const gaps = at.slice(1).map((v, i) => v - at[i]);
    expect(Math.min(...gaps)).toBe(9);
    expect(Math.max(...gaps)).toBe(13);
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    expect(mean).toBeGreaterThan(10.7);
    expect(mean).toBeLessThan(11.3);
  });

  it('min = max = 1 sneezes on every boop (the ?sneeze dev check)', () => {
    expect(run(sneezeSpacing({ min: 1, max: 1 }), 5)).toEqual([true, true, true, true, true]);
  });
});
