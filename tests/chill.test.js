import { describe, it, expect } from 'vitest';
import { movePlanner, floatStart, floatStep, bobOffset, resolveMode } from '../src/logic/chill.js';

const seq = (...vals) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};
const bounds = { minX: 200, maxX: 520, minY: 300, maxY: 1000 };

describe('movePlanner', () => {
  it('floats min..max times, then peeks once, and repeats', () => {
    const p = movePlanner({ min: 2, max: 3, rng: seq(0, 0.99) }); // 2 floats, then 3
    const moves = Array.from({ length: 8 }, () => p.next());
    expect(moves).toEqual(['float', 'float', 'peek', 'float', 'float', 'float', 'peek', 'float']);
  });
  it('never peeks twice in a row', () => {
    const p = movePlanner({ min: 2, max: 3 });
    const moves = Array.from({ length: 200 }, () => p.next());
    for (let i = 1; i < moves.length; i++) expect(moves[i] === 'peek' && moves[i - 1] === 'peek').toBe(false);
  });
});

describe('floatStart', () => {
  it('starts fully off the left edge heading right', () => {
    const s = floatStart({ bounds, hw: 150, width: 720, driftDeg: 12, rng: seq(0.1, 0.5, 0.5) });
    expect(s.side).toBe('left');
    expect(s.x).toBe(-150);
    expect(s.dx).toBeGreaterThan(0);
  });
  it('starts fully off the right edge heading left', () => {
    const s = floatStart({ bounds, hw: 150, width: 720, driftDeg: 12, rng: seq(0.9, 0.5, 0.5) });
    expect(s.side).toBe('right');
    expect(s.x).toBe(870);
    expect(s.dx).toBeLessThan(0);
  });
  it('starts inside the play height and never steeper than the drift angle', () => {
    for (let i = 0; i < 100; i++) {
      const s = floatStart({ bounds, hw: 150, width: 720, driftDeg: 12 });
      expect(s.y).toBeGreaterThanOrEqual(bounds.minY);
      expect(s.y).toBeLessThanOrEqual(bounds.maxY);
      expect(Math.abs(Math.atan2(s.dy, Math.abs(s.dx)) * 180 / Math.PI)).toBeLessThanOrEqual(12 + 1e-9);
      expect(Math.hypot(s.dx, s.dy)).toBeCloseTo(1);
    }
  });
});

describe('floatStep', () => {
  const geo = { bounds, hw: 150, width: 720 };
  it('crosses the screen and reports done once fully off the far side', () => {
    let p = { x: -150, y: 500, dx: 1, dy: 0 };
    let steps = 0;
    while (!p.done && steps < 1000) {
      p = floatStep(p, 10, geo);
      steps++;
    }
    expect(p.done).toBe(true);
    expect(p.x - 150).toBeGreaterThan(720);
    expect(steps).toBe(103); // (720 + 300) / 10, then one more
  });
  it('bounces softly off the top and bottom of the play area', () => {
    const up = floatStep({ x: 300, y: 301, dx: 0.9, dy: -0.4 }, 10, geo);
    expect(up.y).toBe(bounds.minY);
    expect(up.dy).toBeGreaterThan(0);
    const down = floatStep({ x: 300, y: 999, dx: 0.9, dy: 0.4 }, 10, geo);
    expect(down.y).toBe(bounds.maxY);
    expect(down.dy).toBeLessThan(0);
  });
});

describe('bobOffset and resolveMode', () => {
  it('bobs between -amp and +amp', () => {
    expect(bobOffset(0, 22, 0.3)).toBe(0);
    expect(bobOffset(1 / (4 * 0.3), 22, 0.3)).toBeCloseTo(22);
  });
  it('is Sprint unless Chill is saved and switched on', () => {
    expect(resolveMode('chill', true)).toBe('chill');
    expect(resolveMode('chill', false)).toBe('sprint');
    expect(resolveMode(null, true)).toBe('sprint');
    expect(resolveMode('nonsense', true)).toBe('sprint');
  });
});

describe('a float-by always ends', () => {
  it('leaves the far side within a bounded time, for any start (incl. a play area squeezed to a line)', () => {
    const squeezed = { minX: 360, maxX: 360, minY: 640, maxY: 640 };
    for (const b of [bounds, squeezed]) {
      for (let i = 0; i < 500; i++) {
        let p = floatStart({ bounds: b, hw: 200, width: 720, driftDeg: 12 });
        let steps = 0;
        while (!p.done && steps < 10000) {
          p = floatStep(p, 5, { bounds: b, hw: 200, width: 720 });
          steps++;
        }
        // (720 + 400) / (5 * cos 12°) ≈ 229 steps at most
        expect(steps).toBeLessThanOrEqual(230);
      }
    }
  });
});
