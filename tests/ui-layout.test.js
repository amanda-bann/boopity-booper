import { describe, it, expect } from 'vitest';
import { pickSpot, wrapRows, rectsOverlap, rectInside, fitScale, minTapGamePx, truncateToWidth, logoLayout, modeTagWidth } from '../src/logic/ui-layout.js';

const seq = (vals) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};
const mulberry = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

describe('rect helpers', () => {
  it('detects overlap but not touching edges', () => {
    expect(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toBe(true);
    expect(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 })).toBe(false);
  });
  it('checks containment', () => {
    expect(rectInside({ x: 1, y: 1, w: 5, h: 5 }, { x: 0, y: 0, w: 10, h: 10 })).toBe(true);
    expect(rectInside({ x: 6, y: 1, w: 5, h: 5 }, { x: 0, y: 0, w: 10, h: 10 })).toBe(false);
  });
  it('fits an image inside a box', () => {
    expect(fitScale(1200, 400, 688, 260)).toBeCloseTo(688 / 1200);
    expect(fitScale(100, 100, 300, 200, false)).toBe(1);
  });
});

describe('pickSpot (Tek pop-up spots)', () => {
  const screen = { x: 0, y: 0, w: 720, h: 1280 };
  const logo = { x: 0, y: 0, w: 720, h: 360 };
  const picker = { x: 0, y: 760, w: 720, h: 520 };
  const bounds = { x: 16, y: 376, w: 688, h: 368 };
  const size = { w: 300, h: 330 };

  it('always keeps the box on screen and off the logo and picker', () => {
    const rng = mulberry(7);
    let last = null;
    for (let i = 0; i < 500; i++) {
      const p = pickSpot({ bounds, size, avoid: [logo, picker], last, minMove: 140, rng });
      const r = { ...p, ...size };
      expect(rectInside(r, screen)).toBe(true);
      expect(rectInside(r, bounds)).toBe(true);
      expect(rectsOverlap(r, logo)).toBe(false);
      expect(rectsOverlap(r, picker)).toBe(false);
      last = p;
    }
  });

  it('pops up in a different spot from the last one', () => {
    const rng = mulberry(42);
    let last = pickSpot({ bounds, size, rng });
    for (let i = 0; i < 500; i++) {
      const p = pickSpot({ bounds, size, avoid: [logo, picker], last, minMove: 140, rng });
      expect(Math.hypot(p.x - last.x, p.y - last.y)).toBeGreaterThanOrEqual(140);
      last = p;
    }
  });

  it('falls back to the farthest valid spot when the rng keeps repeating the last spot', () => {
    const last = { x: 16, y: 376 };
    const p = pickSpot({ bounds, size, last, minMove: 140, rng: seq([0]) });
    expect(p).not.toEqual(last);
    expect(Math.hypot(p.x - last.x, p.y - last.y)).toBeGreaterThan(140);
  });

  it('avoids rects that sit inside the bounds', () => {
    const blocker = { x: 0, y: 0, w: 500, h: 1280 };
    const p = pickSpot({ bounds: { x: 0, y: 0, w: 900, h: 400 }, size: { w: 100, h: 100 }, avoid: [blocker], rng: mulberry(3) });
    expect(p.x).toBeGreaterThanOrEqual(500);
  });

  it('returns null when the box cannot fit', () => {
    expect(pickSpot({ bounds: { x: 0, y: 0, w: 100, h: 100 }, size: { w: 200, h: 50 } })).toBeNull();
  });
});

describe('wrapRows (dog picker chips)', () => {
  it('wraps into rows no wider than the max and centres them', () => {
    const { rows, positions, height } = wrapRows([200, 200, 200, 300], { maxWidth: 688, rowHeight: 100, gap: 16, x: 16, y: 800 });
    expect(rows).toEqual([[0, 1, 2], [3]]);
    expect(height).toBe(216);
    expect(positions[0]).toEqual({ x: 16 + (688 - 632) / 2, y: 800, w: 200, h: 100 });
    expect(positions[3]).toEqual({ x: 16 + (688 - 300) / 2, y: 916, w: 300, h: 100 });
    for (const p of positions) expect(p.x + p.w).toBeLessThanOrEqual(16 + 688);
  });
  it('clamps an over-wide chip onto its own row', () => {
    const { rows, positions } = wrapRows([100, 900, 100], { maxWidth: 500, rowHeight: 96, gap: 10 });
    expect(rows).toEqual([[0], [1], [2]]);
    expect(positions[1].w).toBe(500);
  });
  it('handles no items', () => {
    expect(wrapRows([], { maxWidth: 500, rowHeight: 96 }).height).toBe(0);
  });
});

describe('minTapGamePx', () => {
  it('keeps the design size on big screens and grows on an iPhone SE', () => {
    expect(minTapGamePx(108, 1)).toBe(108);
    const se = 1280 / 547; // game px per CSS px with Safari toolbars
    const h = minTapGamePx(100, se);
    expect(h / se).toBeGreaterThanOrEqual(46);
  });
});

describe('truncateToWidth', () => {
  const measure = (t) => Array.from(t).length * 10;
  it('leaves short labels alone', () => expect(truncateToWidth('Tek', 100, measure)).toBe('Tek'));
  it('cuts long labels with an ellipsis', () => {
    const t = truncateToWidth('Biscuit the Magnificent', 100, measure);
    expect(t.endsWith('…')).toBe(true);
    expect(measure(t)).toBeLessThanOrEqual(100);
  });
  it('keeps markup characters as literal text', () => {
    expect(truncateToWidth('<b>Rex</b>', 1000, measure)).toBe('<b>Rex</b>');
  });
});

describe('logoLayout', () => {
  const base = { aspect: 3, top: 128, maxH: 260, minH: 80, compactTop: 16, compactMaxW: 448, contentW: 688 };
  it('uses the full-width layout when there is room', () => {
    const l = logoLayout({ ...base, bottomLimit: 600 });
    expect(l.top).toBe(128);
    expect(l.maxH).toBeCloseTo(688 / 3);
  });
  it('moves up beside the mute button when the picker is crowded', () => {
    const l = logoLayout({ ...base, bottomLimit: 260 });
    expect(l.top).toBe(16);
    expect(l.maxW).toBe(448);
    expect(l.top + l.maxH).toBeLessThanOrEqual(260);
  });
});

describe('mode tags', () => {
  it('three mode tags fit the content width on the smallest phone', () => {
    const se = 1280 / 547; // same smallest phone as minTapGamePx above
    const look = { h: 70, pad: 26 };
    const hitH = minTapGamePx(look.h, se, 46);
    const w = modeTagWidth([90, 80, 70], hitH, look.pad); // generous label widths at font 30
    const contentW = 720 - 2 * 16; // CONTENT_W = GAME_WIDTH - UI_SIDE_MARGIN * 2 (Start.js)
    expect(w * 3 + 16 * 2).toBeLessThanOrEqual(contentW);
  });
});
