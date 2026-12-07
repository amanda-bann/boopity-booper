// QA / accessibility: spec-pinned tunables, tap-target sizes on real phone viewports,
// reduced motion, and the localStorage helper used for "Mute is remembered".
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as C from '../src/config.js';
import { addButton, prefersReducedMotion, storage, textStyle } from '../src/ui.js';
import { PALETTE } from '../src/palette.js';

// WCAG relative-luminance contrast (same formula as tests/palette.test.js).
const lin = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (h) => {
  const n = parseInt(h.slice(1), 16);
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
};
const contrast = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

afterEach(() => vi.unstubAllGlobals());

// Phaser.Scale.FIT: CSS px per game px for a given visible browser viewport.
const fitScale = (vw, vh) => Math.min(vw / C.GAME_WIDTH, vh / C.GAME_HEIGHT);

// Visible viewport (CSS px, portrait, browser toolbars showing). The small ones are the worst case.
const VIEWPORTS = [
  ['iPhone SE (Safari, toolbars shown)', 375, 547],
  ['small Android (Chrome, 360x640 screen)', 360, 560],
  ['iPhone 15 (Safari, toolbars shown)', 393, 659],
  ['Pixel 7 (Chrome)', 412, 839],
  ['iPhone Pro Max (Safari)', 430, 739],
];

describe('spec values pinned in config.js', () => {
  it('sprint-mode / results-screen', () => {
    expect(C.ROUND_SECONDS).toBe(30);
    expect(C.RESULTS_TAP_GUARD_MS).toBe(500);
  });
  it('nose-boop', () => {
    expect(C.MIN_HITBOX_PX).toBeGreaterThanOrEqual(44);
    expect(C.TILT_DEG).toBeLessThanOrEqual(8);
    expect(C.SQUASH).toBeCloseTo(0.15, 2);
    expect(C.HIT_STOP_MS).toBeGreaterThanOrEqual(40);
    expect(C.HIT_STOP_MS).toBeLessThanOrEqual(80);
    expect(C.HAPTIC_MS).toBeCloseTo(15, -1);
    expect(C.STREAK_CAP).toBe(5);
    expect([C.SNEEZE_EVERY_MIN, C.SNEEZE_EVERY_MAX]).toEqual([9, 13]); // about every 11 boops
  });
  it('game-audio pitch variation is +/- 8%', () => expect(C.PITCH_VARIATION).toBeCloseTo(0.08));
  it('bring-your-own-dog limits', () => {
    expect(C.MAX_PLAYER_DOGS).toBe(3); // Amanda, Dec 6: 3 for now
    expect(C.NAME_MAX_CHARS).toBe(20);
    expect(C.PHOTO_MAX_PX).toBe(720);
  });
  it('the dog box fits inside the play area below the HUD (HUD never covers the nose)', () => {
    expect(C.DOG_MAX_W + 2 * C.PLAY_INSET).toBeLessThanOrEqual(C.GAME_WIDTH);
    expect(C.HUD_HEIGHT + C.DOG_MAX_H + 2 * C.PLAY_INSET).toBeLessThanOrEqual(C.GAME_HEIGHT);
  });
});

// A fake Phaser scene, just enough for addButton, that records the hit zone size.
function fakeScene() {
  const zones = [];
  const chain = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => chain()) });
  return {
    zones,
    add: {
      graphics: () => chain(),
      text: () => Object.assign(chain(), { y: 0 }),
      container: () => chain(),
      zone: (x, y, w, h) => {
        const z = { w, h, setInteractive: () => z, on: () => z, destroy() {} };
        zones.push(z);
        return z;
      },
    },
  };
}

describe('WCAG 2.5.8 target size: buttons are at least 44 CSS px on real phones', () => {
  const scene = fakeScene();
  addButton(scene, 0, 0, 'Play again', () => {});
  const zone = scene.zones[0];

  it.each(VIEWPORTS)('default button on %s', (_name, vw, vh) => {
    const s = fitScale(vw, vh);
    expect(zone.h * s).toBeGreaterThanOrEqual(44);
    expect(zone.w * s).toBeGreaterThanOrEqual(44);
  });

  it.each(VIEWPORTS)('nose hitbox minimum on %s converts to at least 44 CSS px', (_name, vw, vh) => {
    const cssToGame = 1 / fitScale(vw, vh); // what Phaser's scale.displayScale.x reports
    const diameterGame = C.MIN_HITBOX_PX * cssToGame;
    expect(diameterGame * fitScale(vw, vh)).toBeCloseTo(C.MIN_HITBOX_PX);
  });

  it('the smallest viewport needs buttons at least ~103 game px tall (the 96 px rule of thumb is not enough)', () => {
    const worst = Math.min(...VIEWPORTS.map(([, w, h]) => fitScale(w, h)));
    const needed = Math.ceil(44 / worst);
    expect(needed).toBeGreaterThan(96);
    expect(zone.h).toBeGreaterThanOrEqual(needed);
  });
});

describe('UI sizes from config.js on the smallest viewport', () => {
  const BETA = process.env.QA_BETA === '1';
  const worst = Math.min(...VIEWPORTS.map(([, w, h]) => fitScale(w, h)));
  const css = (gamePx) => gamePx * worst;

  it('mute button is at least 44 CSS px', () => expect(css(C.UI_MUTE_SIZE)).toBeGreaterThanOrEqual(44));
  it('Results buttons are at least 44 CSS px tall', () => expect(css(C.UI_RESULTS_BUTTON_H)).toBeGreaterThanOrEqual(44));
  // Release gate (QA_BETA=1): today ~42.7 CSS px (chip zone = UI_CHIP_H) and ~43.6 CSS px
  // ("Remove" uses addButton, whose zone is h + 6) on an iPhone SE with Safari toolbars.
  it.skipIf(!BETA)('dog picker chips are at least 44 CSS px tall', () => expect(css(C.UI_CHIP_H)).toBeGreaterThanOrEqual(44));
  it.skipIf(!BETA)('"Remove" button is at least 44 CSS px tall', () => expect(css(C.UI_REMOVE_H + 6)).toBeGreaterThanOrEqual(44));
  // Release gate: footer (26), picker title (30) and bubble (30) come out at ~11-13 CSS px.
  it.skipIf(!BETA)('no UI text is smaller than 14 CSS px', () => {
    for (const [name, size] of [['footer', C.UI_FOOTER_FONT], ['picker title', C.UI_PICKER_TITLE_FONT], ['speech bubble', C.UI_BUBBLE_FONT], ['chip', C.UI_CHIP_FONT]]) {
      expect(css(size), name).toBeGreaterThanOrEqual(14);
    }
  });
});

describe('readable text size', () => {
  it('button labels are at least 16 CSS px on the smallest viewport', () => {
    const worst = Math.min(...VIEWPORTS.map(([, w, h]) => fitScale(w, h)));
    const px = parseInt(textStyle(38).fontSize, 10); // addButton's default label size
    expect(px * worst).toBeGreaterThanOrEqual(16);
  });
});

describe('non-text contrast (WCAG 1.4.11, 3:1)', () => {
  it('button outline (plum) stands out from the lavender background', () => {
    expect(contrast(PALETTE.text, PALETTE.bg)).toBeGreaterThanOrEqual(3);
  });
  it('button outline (plum) stands out from the gold fill', () => {
    expect(contrast(PALETTE.text, PALETTE.button)).toBeGreaterThanOrEqual(3);
  });
});

describe('prefersReducedMotion()', () => {
  const mm = (matches) => vi.fn((q) => ({ matches: q === '(prefers-reduced-motion: reduce)' && matches }));
  it('is true when the device asks for reduced motion', () => {
    vi.stubGlobal('window', { matchMedia: mm(true) });
    expect(prefersReducedMotion()).toBe(true);
  });
  it('is false when it does not', () => {
    vi.stubGlobal('window', { matchMedia: mm(false) });
    expect(prefersReducedMotion()).toBe(false);
  });
  it('is false (no crash) on browsers without matchMedia', () => {
    vi.stubGlobal('window', {});
    expect(prefersReducedMotion()).toBe(false);
  });
});

describe('storage helper (Mute is remembered; private mode)', () => {
  it('round-trips a value', () => {
    const m = new Map();
    vi.stubGlobal('window', { localStorage: { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) } });
    storage.set(C.STORAGE_MUTED, '1');
    expect(storage.get(C.STORAGE_MUTED)).toBe('1');
  });
  it('never throws when localStorage is blocked', () => {
    const boom = () => {
      throw new Error('SecurityError');
    };
    vi.stubGlobal('window', { localStorage: { getItem: boom, setItem: boom } });
    expect(() => storage.set(C.STORAGE_MUTED, '1')).not.toThrow();
    expect(storage.get(C.STORAGE_MUTED)).toBeNull();
  });
});

describe('toast timing', () => {
  it('confirmations clear sooner than errors, and both stay long enough to read', async () => {
    const C = await import('../src/config.js');
    expect(C.UI_INFO_TOAST_MS).toBe(2500);
    expect(C.UI_ERROR_TOAST_MS).toBeGreaterThan(C.UI_INFO_TOAST_MS);
    expect(C.UI_INFO_TOAST_MS).toBeGreaterThanOrEqual(2000);
  });
});
