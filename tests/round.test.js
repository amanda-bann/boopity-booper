import { describe, it, expect } from 'vitest';
import { RoundState, Streak, rollSneeze } from '../src/logic/round.js';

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

describe('rollSneeze', () => {
  it('uses the chance', () => {
    expect(rollSneeze(1 / 25, () => 0.01)).toBe(true);
    expect(rollSneeze(1 / 25, () => 0.04)).toBe(false);
  });
  it('is about 1 in 25', () => {
    let n = 0;
    let seed = 1;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 25000; i++) if (rollSneeze(1 / 25, rng)) n++;
    expect(n).toBeGreaterThan(800);
    expect(n).toBeLessThan(1200);
  });
});
