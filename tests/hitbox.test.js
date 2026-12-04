import { describe, it, expect } from 'vitest';
import { isBoop, isMousePointer, noseCentre, noseRadius } from '../src/logic/hitbox.js';

const sprite = (o = {}) => ({
  x: 360, y: 640, width: 600, height: 400, scaleX: 0.5, scaleY: 0.5, rotation: 0, originX: 0.5, originY: 0.5, ...o,
});
const nose = { x: 0.5, y: 0.75, r: 0.1 }; // drawn at (360, 690), radius 30

describe('noseCentre', () => {
  it('maps fractions to screen coordinates', () => {
    expect(noseCentre(sprite(), nose)).toEqual({ x: 360, y: 690 });
  });
  it('follows rotation', () => {
    const c = noseCentre(sprite({ rotation: Math.PI / 2 }), nose);
    expect(c.x).toBeCloseTo(310);
    expect(c.y).toBeCloseTo(640);
  });
  it('follows squish', () => {
    expect(noseCentre(sprite({ scaleY: 0.425 }), nose).y).toBeCloseTo(682.5);
  });
});

describe('isBoop', () => {
  it('counts a tap on the nose', () => {
    expect(isBoop({ x: 360, y: 690 }, sprite(), nose)).toBe(true);
    expect(isBoop({ x: 385, y: 700 }, sprite(), nose)).toBe(true);
  });
  it('misses an ear, the body, and the background', () => {
    expect(isBoop({ x: 250, y: 560 }, sprite(), nose)).toBe(false);
    expect(isBoop({ x: 360, y: 640 }, sprite(), nose)).toBe(false);
    expect(isBoop({ x: 20, y: 20 }, sprite(), nose)).toBe(false);
  });
  it('tracks a moved dog', () => {
    const moved = sprite({ x: 100, y: 300 });
    expect(isBoop({ x: 100, y: 350 }, moved, nose)).toBe(true);
    expect(isBoop({ x: 360, y: 690 }, moved, nose)).toBe(false);
  });
  it('boundary is inclusive', () => {
    expect(isBoop({ x: 390, y: 690 }, sprite(), nose)).toBe(true);
    expect(isBoop({ x: 390.5, y: 690 }, sprite(), nose)).toBe(false);
  });
});

describe('44 CSS px minimum hitbox', () => {
  const tiny = { x: 0.5, y: 0.5, r: 0.01 }; // drawn radius 3 game px
  it('uses 22 CSS px radius when the drawn nose is smaller', () => {
    expect(noseRadius(sprite(), tiny, { minHitboxCss: 44, cssToGame: 1 })).toBe(22);
    expect(isBoop({ x: 382, y: 640 }, sprite(), tiny, { minHitboxCss: 44, cssToGame: 1 })).toBe(true);
    expect(isBoop({ x: 383, y: 640 }, sprite(), tiny, { minHitboxCss: 44, cssToGame: 1 })).toBe(false);
  });
  it('converts CSS px to game px on a scaled-down screen', () => {
    // 720-wide canvas shown 360 CSS px wide: 1 CSS px = 2 game px
    expect(noseRadius(sprite(), tiny, { minHitboxCss: 44, cssToGame: 2 })).toBe(44);
  });
  it('keeps the larger drawn radius', () => {
    expect(noseRadius(sprite(), nose, { minHitboxCss: 44, cssToGame: 1 })).toBe(30);
  });
});

describe('mouse and trackpad get a bigger nose target', () => {
  const sprite = { x: 0, y: 0, width: 400, height: 400, scaleX: 1, scaleY: 1, rotation: 0, originX: 0.5, originY: 0.5 };
  const small = { x: 0.5, y: 0.5, r: 0.02 }; // drawn radius 8 game px
  const big = { x: 0.5, y: 0.5, r: 0.2 }; // drawn radius 80 game px
  const mouseOpts = { minHitboxCss: 44, cssToGame: 1, mouse: true, mouseScale: 2, minHitboxMouseCss: 88 };

  it('a small nose gets the 88 CSS px minimum for the mouse, 44 for touch', () => {
    expect(noseRadius(sprite, small, { minHitboxCss: 44, cssToGame: 1 })).toBe(22);
    expect(noseRadius(sprite, small, mouseOpts)).toBe(44);
  });

  it('a big nose gets twice its drawn radius for the mouse only', () => {
    expect(noseRadius(sprite, big, { minHitboxCss: 44, cssToGame: 1 })).toBeCloseTo(80);
    expect(noseRadius(sprite, big, mouseOpts)).toBeCloseTo(160);
  });

  it('a click 30 px off a small nose is a boop with the mouse and a miss with a finger', () => {
    const p = { x: 30, y: 0 };
    expect(isBoop(p, sprite, small, mouseOpts)).toBe(true);
    expect(isBoop(p, sprite, small, { minHitboxCss: 44, cssToGame: 1 })).toBe(false);
  });

  it('tells mouse pointers from touch and pen', () => {
    expect(isMousePointer({ wasTouch: false })).toBe(true);
    expect(isMousePointer({ wasTouch: true })).toBe(false);
    expect(isMousePointer({ wasTouch: false, event: { pointerType: 'pen' } })).toBe(false);
    expect(isMousePointer({ wasTouch: true, event: { pointerType: 'mouse' } })).toBe(true);
    expect(isMousePointer(undefined)).toBe(false);
  });
});
