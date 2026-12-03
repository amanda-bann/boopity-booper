import { describe, it, expect } from 'vitest';
import { alphaFromConfidence, coverage, alphaBounds, scaleBox, alphaToRgba } from '../src/byod/mask.js';

describe('alphaFromConfidence', () => {
  it('is transparent below lo, opaque above hi, smooth between', () => {
    const a = alphaFromConfidence(new Float32Array([0, 0.3, 0.5, 0.7, 1]));
    expect(a[0]).toBe(0);
    expect(a[1]).toBe(0);
    expect(a[2]).toBe(128);
    expect(a[3]).toBe(255);
    expect(a[4]).toBe(255);
  });
});

describe('coverage', () => {
  it('is the share of mostly-opaque pixels', () => {
    expect(coverage(new Uint8ClampedArray([0, 127, 128, 255]))).toBe(0.5);
    expect(coverage(new Uint8ClampedArray([]))).toBe(0);
  });
});

describe('alphaBounds', () => {
  const w = 10;
  const h = 8;
  const alpha = new Uint8ClampedArray(w * h);
  for (let y = 2; y <= 4; y++) for (let x = 3; x <= 6; x++) alpha[y * w + x] = 255;
  it('finds the box around the dog', () => {
    expect(alphaBounds(alpha, w, h, 16, 0)).toEqual({ x: 3, y: 2, w: 4, h: 3 });
  });
  it('pads and stays inside the mask', () => {
    expect(alphaBounds(alpha, w, h, 16, 0.5)).toEqual({ x: 1, y: 0, w: 8, h: 7 });
  });
  it('returns null for an empty mask', () => {
    expect(alphaBounds(new Uint8ClampedArray(w * h), w, h)).toBe(null);
  });
});

describe('scaleBox', () => {
  it('scales mask px to image px, rounding outwards', () => {
    expect(scaleBox({ x: 1, y: 1, w: 2, h: 2 }, 3, 3, 10, 10)).toEqual({ x: 3, y: 3, w: 7, h: 7 });
  });
});

describe('alphaToRgba', () => {
  it('puts alpha in the 4th channel', () => {
    expect([...alphaToRgba(new Uint8ClampedArray([7, 9]))]).toEqual([0, 0, 0, 7, 0, 0, 0, 9]);
  });
});
