import { describe, it, expect } from 'vitest';
import {
  fitScale,
  worstCaseHalfExtents,
  playBounds,
  clampToBounds,
  stepBounce,
  avoidAxes,
  randomDirection,
  nudgeDirection,
  musicRate,
  placeForNose,
  frameSteps,
} from '../src/fx/motion.js';
import * as C from '../src/config.js';

const deg = (dx, dy) => (Math.atan2(Math.abs(dy), Math.abs(dx)) * 180) / Math.PI;
const offAxisBy = (d) => Math.min(deg(d.dx, d.dy), 90 - deg(d.dx, d.dy));

describe('fitScale', () => {
  it('fits inside the box and keeps the aspect ratio', () => {
    expect(fitScale(760, 440, 380, 440)).toBeCloseTo(0.5);
    expect(fitScale(380, 880, 380, 440)).toBeCloseTo(0.5);
    expect(fitScale(0, 10, 380, 440)).toBe(1);
  });
});

describe('play bounds', () => {
  const b = playBounds({ width: 720, height: 1280, top: 140, inset: 16, hw: 100, hh: 120 });
  it('keeps the whole dog below the HUD and inside the inset', () => {
    expect(b).toEqual({ minX: 116, maxX: 604, minY: 276, maxY: 1144 });
  });
  it('collapses to the middle when the dog is too big', () => {
    const c = playBounds({ width: 720, height: 1280, top: 140, inset: 16, hw: 400, hh: 700 });
    expect(c.minX).toBe(c.maxX);
    expect(c.minY).toBe(c.maxY);
  });
  it('worst-case extents grow with squash and tilt', () => {
    const plain = worstCaseHalfExtents(380, 440);
    const juiced = worstCaseHalfExtents(380, 440, { squash: 0.15, maxTiltDeg: 10 });
    expect(plain).toEqual({ hw: 190, hh: 220 });
    expect(juiced.hw).toBeGreaterThan(190 * 1.15);
    expect(juiced.hh).toBeGreaterThan(220 * 1.15);
  });
  it('clampToBounds', () => {
    expect(clampToBounds(0, 2000, b)).toEqual({ x: 116, y: 1144 });
  });
});

describe('stepBounce', () => {
  const b = { minX: 0, maxX: 100, minY: 0, maxY: 100 };
  it('moves in a straight line inside the bounds', () => {
    expect(stepBounce(50, 50, 1, 0, 10, b)).toEqual({ x: 60, y: 50, dx: 1, dy: 0 });
  });
  it('reflects off an edge and flips that axis', () => {
    const r = stepBounce(95, 50, 1, 0, 10, b);
    expect(r.x).toBeCloseTo(95);
    expect(r.dx).toBe(-1);
    const l = stepBounce(5, 5, -Math.SQRT1_2, -Math.SQRT1_2, 10, b);
    expect(l.dx).toBeGreaterThan(0);
    expect(l.dy).toBeGreaterThan(0);
  });
  it('stays inside after a huge step (several spans)', () => {
    const r = stepBounce(50, 50, 0.6, 0.8, 12345, b);
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.x).toBeLessThanOrEqual(100);
    expect(r.y).toBeGreaterThanOrEqual(0);
    expect(r.y).toBeLessThanOrEqual(100);
  });
  it('a long random walk never leaves the bounds', () => {
    let s = { x: 50, y: 50, dx: 0.6, dy: 0.8 };
    for (let i = 0; i < 5000; i++) {
      s = stepBounce(s.x, s.y, s.dx, s.dy, 7.3, b);
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThanOrEqual(100);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThanOrEqual(100);
    }
  });
  it('collapsed bounds pin the axis', () => {
    expect(stepBounce(10, 50, 1, 0, 5, { minX: 30, maxX: 30, minY: 0, maxY: 100 }).x).toBe(30);
  });
});

describe('direction helpers keep off the axes', () => {
  it('the config keeps at least 15 degrees off the axes', () => {
    expect(C.MIN_AXIS_ANGLE_DEG).toBeGreaterThanOrEqual(15);
  });
  it('avoidAxes pushes flat headings away from the axes and keeps the quadrant', () => {
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0.01], [0.01, -1], [-1, -1e-6]]) {
      const d = avoidAxes(dx, dy, 15);
      expect(Math.hypot(d.dx, d.dy)).toBeCloseTo(1);
      expect(offAxisBy(d)).toBeGreaterThanOrEqual(15 - 1e-9);
      expect(Math.sign(d.dx) || 1).toBe(Math.sign(dx) || 1);
      expect(Math.sign(d.dy) || 1).toBe(Math.sign(dy) || 1);
    }
  });
  it('leaves a good diagonal alone', () => {
    const d = avoidAxes(Math.SQRT1_2, -Math.SQRT1_2, 15);
    expect(d.dx).toBeCloseTo(Math.SQRT1_2);
    expect(d.dy).toBeCloseTo(-Math.SQRT1_2);
  });
  it('randomDirection and nudgeDirection always stay off the axes', () => {
    for (let i = 0; i < 200; i++) {
      const r = i / 200;
      const d = randomDirection(C.MIN_AXIS_ANGLE_DEG, () => r);
      expect(offAxisBy(d)).toBeGreaterThanOrEqual(C.MIN_AXIS_ANGLE_DEG - 1e-9);
      const n = nudgeDirection(d.dx, d.dy, C.DIRECTION_NUDGE_DEG, C.MIN_AXIS_ANGLE_DEG, () => 1 - r);
      expect(Math.hypot(n.dx, n.dy)).toBeCloseTo(1);
      expect(offAxisBy(n)).toBeGreaterThanOrEqual(C.MIN_AXIS_ANGLE_DEG - 1e-9);
    }
  });
  it('a nudge turns by at most the nudge angle (before the axis guard)', () => {
    const n = nudgeDirection(Math.SQRT1_2, Math.SQRT1_2, 25, 0, () => 1);
    expect(deg(n.dx, n.dy)).toBeCloseTo(70);
  });
  it('reflection keeps the heading off the axes', () => {
    const d = avoidAxes(1, 0, 15);
    const r = stepBounce(99, 50, d.dx, d.dy, 10, { minX: 0, maxX: 100, minY: 0, maxY: 100 });
    expect(offAxisBy(r)).toBeGreaterThanOrEqual(15 - 1e-9);
  });
});

describe('placeForNose', () => {
  it('puts the new nose exactly on the old nose point', () => {
    const nose = { x: 0.3, y: 0.7 };
    const p = placeForNose(400, 600, nose, 500, 600, 0.5);
    // nose drawn at centre + (nose - 0.5) * size * scale
    expect(p.x + (0.3 - 0.5) * 500 * 0.5).toBeCloseTo(400);
    expect(p.y + (0.7 - 0.5) * 600 * 0.5).toBeCloseTo(600);
  });
});

describe('frameSteps', () => {
  it('the timer uses the real delta; movement is capped', () => {
    expect(frameSteps(16, 250, 50)).toEqual({ timerMs: 16, moveMs: 16 });
    expect(frameSteps(120, 250, 50)).toEqual({ timerMs: 120, moveMs: 50 });
  });
  it('guards huge jumps and bad values', () => {
    expect(frameSteps(5000, 250, 50)).toEqual({ timerMs: 250, moveMs: 50 });
    expect(frameSteps(-3, 250, 50)).toEqual({ timerMs: 0, moveMs: 0 });
    expect(frameSteps(NaN, 250, 50)).toEqual({ timerMs: 0, moveMs: 0 });
  });
  it('config: movement cap is tighter than the timer guard', () => {
    expect(C.MAX_MOVE_DELTA_MS).toBeLessThanOrEqual(C.MAX_FRAME_DELTA_MS);
  });
});

describe('musicRate', () => {
  it('runs from 1.0 to the max rate and is clamped', () => {
    expect(musicRate(0, 1.5)).toBe(1);
    expect(musicRate(0.5, 1.5)).toBeCloseTo(1.25);
    expect(musicRate(1, 1.5)).toBe(1.5);
    expect(musicRate(2, 1.5)).toBe(1.5);
  });
});
