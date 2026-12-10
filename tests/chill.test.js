import { describe, it, expect } from 'vitest';
import { movePlanner, passSpeed, balloonStart, balloonStep, edgePeek, floatStart, floatStep, bobOffset, resolveMode, availableModes } from '../src/logic/chill.js';

const seq = (...vals) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};
const bounds = { minX: 200, maxX: 520, minY: 300, maxY: 1000 };

describe('movePlanner', () => {
  const weights = { float: 3, wave: 2, balloon: 2, peek: 1.5, edge: 1.5 };
  it('never repeats a move back to back, and uses every move', () => {
    const p = movePlanner({ weights });
    const moves = Array.from({ length: 2000 }, () => p.next());
    for (let i = 1; i < moves.length; i++) expect(moves[i]).not.toBe(moves[i - 1]);
    expect(new Set(moves)).toEqual(new Set(Object.keys(weights)));
  });
  it('never picks a move with no weight', () => {
    const p = movePlanner({ weights: { float: 1, peek: 0, wave: 1 } });
    expect(Array.from({ length: 200 }, () => p.next())).not.toContain('peek');
  });
  it('picks by weight', () => {
    const p = movePlanner({ weights: { float: 1, wave: 1 }, rng: () => 0 });
    expect([p.next(), p.next(), p.next()]).toEqual(['float', 'wave', 'float']);
  });
});

describe('passSpeed', () => {
  it('stays in min..max, with an occasional zoomie', () => {
    const o = { min: 0.17, max: 0.24, zoomChance: 0.2, zoom: 0.32 };
    let zooms = 0;
    for (let i = 0; i < 2000; i++) {
      const v = passSpeed(o);
      if (v === 0.32) zooms++;
      else {
        expect(v).toBeGreaterThanOrEqual(0.17);
        expect(v).toBeLessThanOrEqual(0.24);
      }
    }
    expect(zooms).toBeGreaterThan(250);
    expect(zooms).toBeLessThan(550);
  });
});

describe('balloon and side peek', () => {
  it('a balloon starts below the screen and always leaves off the top', () => {
    for (let i = 0; i < 300; i++) {
      let p = balloonStart({ bounds, hh: 200, height: 1280, driftDeg: 15 });
      expect(p.y).toBe(1480);
      let steps = 0;
      while (!p.done && steps < 10000) {
        p = balloonStep(p, 5, { bounds, hh: 200 });
        expect(p.x).toBeGreaterThanOrEqual(bounds.minX);
        expect(p.x).toBeLessThanOrEqual(bounds.maxX);
        steps++;
      }
      expect(p.done).toBe(true);
      expect(steps).toBeLessThan(400); // (1280 + 400) / (5 * cos 15°) ≈ 348
    }
  });
  it('a side peek always brings the nose on screen, even when the dog faces away from that edge', () => {
    // Nose 120 px left of centre, peeking in from the left: slide in further.
    const l = edgePeek({ bounds, hw: 150, width: 720, show: 0.6, noseDx: -120, rng: () => 0.1 });
    expect(l.inX - 120).toBeGreaterThanOrEqual(70);
    // Nose 120 px right of centre, peeking in from the right.
    const r = edgePeek({ bounds, hw: 150, width: 720, show: 0.6, noseDx: 120, rng: () => 0.9 });
    expect(r.inX + 120).toBeLessThanOrEqual(720 - 70);
  });
  it('a side peek starts off-screen and shows part of the dog', () => {
    const l = edgePeek({ bounds, hw: 150, width: 720, show: 0.6, noseDx: 100, rng: () => 0.1 }); // nose well inside
    expect(l.side).toBe('left');
    expect(l.fromX).toBe(-150);
    expect(l.inX).toBeCloseTo(30); // 60% of 300 px showing
    const r = edgePeek({ bounds, hw: 150, width: 720, show: 0.6, noseDx: -100, rng: () => 0.9 });
    expect(r.fromX).toBe(870);
    expect(r.inX).toBeCloseTo(690);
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
    expect(resolveMode('chill', { chill: true })).toBe('chill');
    expect(resolveMode('chill', { chill: false })).toBe('sprint');
    expect(resolveMode(null, { chill: true })).toBe('sprint');
    expect(resolveMode('nonsense', { chill: true })).toBe('sprint');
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

describe('availableModes and resolveMode with Lamp', () => {
  it('availableModes lists sprint, then chill and lamp when on', () => {
    expect(availableModes({ chill: false, lamp: false })).toEqual(['sprint']);
    expect(availableModes({ chill: true, lamp: false })).toEqual(['sprint', 'chill']);
    expect(availableModes({ chill: true, lamp: true })).toEqual(['sprint', 'chill', 'lamp']);
  });
  it('resolveMode keeps a saved lamp only when Lamp is on', () => {
    expect(resolveMode('lamp', { chill: true, lamp: true })).toBe('lamp');
    expect(resolveMode('lamp', { chill: true, lamp: false })).toBe('sprint');
  });
});
