import { describe, it, expect } from 'vitest';
import {
  initialCrop,
  clampRect,
  moveRect,
  resizeFromCorner,
  pinchRect,
  zoomRect,
  toPixelRect,
  hitCorner,
  insideRect,
  minSide,
  noseIntoRect,
  noseOutOfRect,
} from '../src/byod/crop.js';

const W = 720;
const H = 540;
const inside = (r) => {
  expect(r.x).toBeGreaterThanOrEqual(0);
  expect(r.y).toBeGreaterThanOrEqual(0);
  expect(r.x + r.w).toBeLessThanOrEqual(W + 1e-9);
  expect(r.y + r.h).toBeLessThanOrEqual(H + 1e-9);
};

describe('initialCrop', () => {
  it('starts centred, covering most of the photo', () => {
    const r = initialCrop(W, H);
    expect(r.w).toBeCloseTo(W * 0.9);
    expect(r.h).toBeCloseTo(H * 0.9);
    expect(r.x + r.w / 2).toBeCloseTo(W / 2);
    expect(r.y + r.h / 2).toBeCloseTo(H / 2);
  });
});

describe('clampRect', () => {
  it('keeps the frame inside the photo', () => {
    inside(clampRect({ x: -50, y: 500, w: 200, h: 200 }, W, H));
    expect(clampRect({ x: -50, y: 500, w: 200, h: 200 }, W, H)).toEqual({ x: 0, y: 340, w: 200, h: 200 });
  });
  it('shrinks a frame bigger than the photo to the photo', () => {
    expect(clampRect({ x: -10, y: -10, w: 9999, h: 9999 }, W, H)).toEqual({ x: 0, y: 0, w: W, h: H });
  });
  it('enforces a minimum size', () => {
    const r = clampRect({ x: 10, y: 10, w: 2, h: 3 }, W, H, 64);
    expect([r.w, r.h]).toEqual([64, 64]);
  });
  it('the minimum is never bigger than a tiny photo', () => {
    expect(minSide(40, 30, 64)).toBe(30);
    expect(clampRect({ x: 0, y: 0, w: 1, h: 1 }, 40, 30, 64)).toEqual({ x: 0, y: 0, w: 30, h: 30 });
  });
  it('allows any aspect ratio', () => {
    expect(clampRect({ x: 0, y: 0, w: 600, h: 100 }, W, H)).toEqual({ x: 0, y: 0, w: 600, h: 100 });
    expect(clampRect({ x: 0, y: 0, w: 80, h: 500 }, W, H)).toEqual({ x: 0, y: 0, w: 80, h: 500 });
  });
});

describe('moveRect', () => {
  it('moves without resizing and stops at the edges', () => {
    const r = moveRect({ x: 100, y: 100, w: 200, h: 200 }, 1000, -1000, W, H);
    expect(r).toEqual({ x: W - 200, y: 0, w: 200, h: 200 });
  });
});

describe('resizeFromCorner', () => {
  const r0 = { x: 100, y: 100, w: 300, h: 200 };
  it('drags the bottom-right corner, top-left stays', () => {
    expect(resizeFromCorner(r0, 'br', 500, 450, W, H)).toEqual({ x: 100, y: 100, w: 400, h: 350 });
  });
  it('drags the top-left corner, bottom-right stays', () => {
    expect(resizeFromCorner(r0, 'tl', 50, 20, W, H)).toEqual({ x: 50, y: 20, w: 350, h: 280 });
  });
  it('cannot drag past the photo', () => {
    const r = resizeFromCorner(r0, 'tr', 9999, -50, W, H);
    expect(r).toEqual({ x: 100, y: 0, w: W - 100, h: 300 });
  });
  it('cannot cross the opposite corner (minimum size)', () => {
    const r = resizeFromCorner(r0, 'br', 0, 0, W, H, 64);
    expect(r).toEqual({ x: 100, y: 100, w: 64, h: 64 });
    const l = resizeFromCorner(r0, 'bl', 9999, 9999, W, H, 64);
    expect(l).toEqual({ x: 400 - 64, y: 100, w: 64, h: H - 100 });
  });
});

describe('pinchRect', () => {
  const start = { x: 200, y: 150, w: 200, h: 100 };
  const mid = { x: 300, y: 200 };
  it('spreading fingers grows the frame about its centre, keeping the aspect', () => {
    const r = pinchRect(start, 100, 150, mid, mid, W, H);
    expect(r.w).toBeCloseTo(300);
    expect(r.h).toBeCloseTo(150);
    expect(r.x + r.w / 2).toBeCloseTo(300);
    expect(r.y + r.h / 2).toBeCloseTo(200);
  });
  it('moving both fingers moves the frame', () => {
    const r = pinchRect(start, 100, 100, mid, { x: 350, y: 220 }, W, H);
    expect(r).toEqual({ x: 250, y: 170, w: 200, h: 100 });
  });
  it('never shrinks below the minimum or grows past the photo', () => {
    const small = pinchRect(start, 100, 1, mid, mid, W, H, 64);
    expect(small.h).toBeCloseTo(64);
    expect(small.w).toBeCloseTo(128);
    const big = pinchRect(start, 100, 10000, mid, mid, W, H);
    inside(big);
    expect(big.w).toBeLessThanOrEqual(W);
    expect(big.h).toBeLessThanOrEqual(H);
  });
  it('ignores a zero starting distance', () => {
    expect(pinchRect(start, 0, 50, mid, mid, W, H)).toEqual(start);
  });
  it('zoomRect grows and shrinks', () => {
    expect(zoomRect(start, 2, W, H).w).toBeCloseTo(400);
    expect(zoomRect(start, 0.5, W, H).w).toBeCloseTo(128); // h capped at 64
  });
});

describe('toPixelRect', () => {
  it('rounds to whole pixels inside the photo', () => {
    expect(toPixelRect({ x: 10.4, y: 20.6, w: 100.2, h: 50.5 }, W, H)).toEqual({ x: 10, y: 21, w: 101, h: 50 });
    const r = toPixelRect({ x: 719.9, y: 539.9, w: 5, h: 5 }, W, H);
    expect(r.x + r.w).toBeLessThanOrEqual(W);
    expect(r.w).toBeGreaterThanOrEqual(1);
  });
});

describe('hit tests', () => {
  const r = { x: 100, y: 100, w: 200, h: 200 };
  it('finds the nearest corner within reach', () => {
    expect(hitCorner(r, 105, 95, 30)).toBe('tl');
    expect(hitCorner(r, 290, 310, 30)).toBe('br');
    expect(hitCorner(r, 200, 200, 30)).toBe(null);
  });
  it('insideRect', () => {
    expect(insideRect(r, 150, 150)).toBe(true);
    expect(insideRect(r, 50, 150)).toBe(false);
  });
});

describe('nose across a trim', () => {
  const box = { x: 100, y: 50, w: 400, h: 300 };
  it('maps into the trimmed image and back', () => {
    const nose = { x: 0.5, y: 0.5, r: 0.05 };
    const inBox = noseIntoRect(nose, W, H, box);
    expect(inBox.x).toBeCloseTo((360 - 100) / 400);
    expect(inBox.y).toBeCloseTo((270 - 50) / 300);
    expect(inBox.r).toBeCloseTo((0.05 * 720) / 400);
    const back = noseOutOfRect(inBox, W, H, box);
    expect(back.x).toBeCloseTo(0.5);
    expect(back.y).toBeCloseTo(0.5);
    expect(back.r).toBeCloseTo(0.05);
  });
  it('clamps a nose outside the box to the edge', () => {
    expect(noseIntoRect({ x: 0, y: 0, r: 0.05 }, W, H, box)).toMatchObject({ x: 0, y: 0 });
  });
});

// Round crop (Amanda, Dec 6): the frame is a square so the pet becomes a round bubble.
import { initialSquare, resizeSquareFromCorner } from '../src/byod/crop.js';

describe('square frame for the round crop', () => {
  it('starts as a centred square covering most of the short side', () => {
    const r = initialSquare(720, 480, 0.8);
    expect(r.w).toBe(r.h);
    expect(r.w).toBeCloseTo(384);
    expect(r.x + r.w / 2).toBeCloseTo(360);
    expect(r.y + r.h / 2).toBeCloseTo(240);
  });

  it('dragging a corner keeps it square, with the opposite corner fixed', () => {
    const start = { x: 100, y: 100, w: 200, h: 200 };
    const r = resizeSquareFromCorner(start, 'br', 400, 350, 720, 720);
    expect(r).toEqual({ x: 100, y: 100, w: 300, h: 300 }); // follows the farther direction
    const l = resizeSquareFromCorner(start, 'tl', 50, 80, 720, 720);
    expect(l.w).toBe(l.h);
    expect(l.x + l.w).toBe(300);
    expect(l.y + l.h).toBe(300);
  });

  it('never leaves the photo or drops under the minimum', () => {
    const start = { x: 400, y: 100, w: 200, h: 200 };
    const big = resizeSquareFromCorner(start, 'br', 2000, 2000, 720, 480);
    expect(big.x + big.w).toBeLessThanOrEqual(720);
    expect(big.y + big.h).toBeLessThanOrEqual(480);
    expect(big.w).toBe(big.h);
    const tiny = resizeSquareFromCorner(start, 'br', 401, 101, 720, 480, 120);
    expect(tiny.w).toBe(120);
  });
});
