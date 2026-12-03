import { describe, it, expect } from 'vitest';
import { speedAt } from '../src/logic/speed.js';
import { ROUND_SECONDS, START_SPEED, END_SPEED } from '../src/config.js';

describe('speedAt', () => {
  it('starts at the start speed and ends at the end speed', () => {
    expect(speedAt(0, 30, 0.25, 0.9)).toBe(0.25);
    expect(speedAt(30, 30, 0.25, 0.9)).toBeCloseTo(0.9);
    expect(speedAt(15, 30, 0.25, 0.9)).toBeCloseTo(0.575);
  });
  it('is close to the end speed with 1 second left', () => {
    const s = speedAt(ROUND_SECONDS - 1, ROUND_SECONDS, START_SPEED, END_SPEED);
    expect(END_SPEED - s).toBeLessThan((END_SPEED - START_SPEED) * 0.05);
  });
  it('never decreases, and is clamped outside the round', () => {
    let prev = -Infinity;
    for (let t = -2; t <= 35; t += 0.1) {
      const s = speedAt(t, 30, START_SPEED, END_SPEED);
      expect(s).toBeGreaterThanOrEqual(prev);
      prev = s;
    }
    expect(speedAt(-5, 30, 0.25, 0.9)).toBe(0.25);
    expect(speedAt(99, 30, 0.25, 0.9)).toBeCloseTo(0.9);
  });
  it('config end speed is not below start speed', () => {
    expect(END_SPEED).toBeGreaterThanOrEqual(START_SPEED);
  });
});
