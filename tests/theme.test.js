// UI theme switch (src/theme/): default = the current look, flags are dev-only, and the
// lo-fi helpers are deterministic.
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseThemeFlags, resolveFontKey, theme, pageFlags, initTheme, setThemeForTest } from '../src/theme/index.js';
import { classic } from '../src/theme/classic.js';
import { ink } from '../src/theme/ink.js';
import { riso } from '../src/theme/riso.js';
import { sticker } from '../src/theme/sticker.js';
import { FONTS } from '../src/theme/fonts.js';
import {
  hashString,
  rng,
  seededAngle,
  roundedRectPoints,
  wobble,
  inkBoxPoints,
  tagPoints,
  place,
  grainDots,
} from '../src/theme/shapes.js';
import { spreadHud } from '../src/theme/hudSpread.js';
import { textStyle } from '../src/ui.js';
import { PALETTE, FONT } from '../src/palette.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** A Graphics stand-in that records every call and chains. */
function recorder() {
  const calls = [];
  const g = new Proxy(
    { calls, depth: 0 },
    {
      get(t, k) {
        if (k in t) return t[k];
        return (...args) => (calls.push([k, ...args]), g);
      },
    },
  );
  return g;
}
const fakeText = (w = 200, h = 50) => {
  const t = { text: '', x: 100, y: 60, originX: 0.5, originY: 0.5, width: w, height: h };
  t.setText = (s) => ((t.text = s), t);
  t.setAngle = () => t;
  return t;
};
const fakeScene = () => ({
  add: { graphics: () => recorder(), tileSprite: () => Object.assign(recorder(), { setOrigin() { return this; } }) },
  textures: { exists: () => true },
});

afterEach(() => setThemeForTest(null));

describe('theme selection', () => {
  it('no flags = style 0 with the current font', () => {
    expect(parseThemeFlags('')).toEqual({ ui: 0, font: null });
    expect(parseThemeFlags('?nosemark')).toEqual({ ui: 0, font: null });
  });

  it('reads ?ui and ?font, and they combine', () => {
    expect(parseThemeFlags('?ui=2')).toEqual({ ui: 2, font: null });
    expect(parseThemeFlags('?font=c')).toEqual({ ui: 0, font: 'c' });
    expect(parseThemeFlags('?ui=3&font=B')).toEqual({ ui: 3, font: 'b' });
    expect(parseThemeFlags('?ui=1&font=system')).toEqual({ ui: 1, font: 'system' });
  });

  it('unknown values fall back to the default', () => {
    expect(parseThemeFlags('?ui=9&font=z')).toEqual({ ui: 0, font: null });
    expect(parseThemeFlags('?ui=abc&font=')).toEqual({ ui: 0, font: null });
    expect(parseThemeFlags('?ui=-1')).toEqual({ ui: 0, font: null });
    expect(parseThemeFlags(undefined)).toEqual({ ui: 0, font: null });
  });

  it('production ignores the flags', () => {
    expect(parseThemeFlags('?ui=2&font=a', { dev: false })).toEqual({ ui: 0, font: null });
  });

  it('with no `location` (tests, workers) the page flags are the default and Boot is not delayed', () => {
    expect(typeof location).toBe('undefined');
    expect(pageFlags()).toEqual({ ui: 0, font: null });
    expect(initTheme()).toBeNull();
    expect(theme().style).toBe(classic);
    expect(theme().font).toBeNull();
  });

  it('font: explicit flag wins, else the style suggestion; "system" means the current font', () => {
    expect(resolveFontKey({ ui: 0, font: null }, classic)).toBeNull();
    expect(resolveFontKey({ ui: 1, font: null }, ink)).toBe(ink.fontKey);
    expect(resolveFontKey({ ui: 1, font: 'c' }, ink)).toBe('c');
    expect(resolveFontKey({ ui: 1, font: 'system' }, ink)).toBeNull();
  });
});

describe('style 0 is exactly the current look', () => {
  it('textStyle matches the original object', () => {
    expect(textStyle(38)).toEqual({ fontFamily: FONT, fontSize: '38px', color: PALETTE.text, fontStyle: 'bold' });
    expect(textStyle(34, { fontStyle: 'normal', align: 'center' })).toEqual({
      fontFamily: FONT,
      fontSize: '34px',
      color: PALETTE.text,
      fontStyle: 'normal',
      align: 'center',
    });
  });

  it('button draws the same rounded slab, drop and outline as before', () => {
    const g = recorder();
    const dy = classic.drawButton(g, { w: 320, h: 100, fill: PALETTE.button, pressed: false });
    expect(dy).toBe(0);
    expect(g.calls).toEqual([
      ['clear'],
      ['fillStyle', 0x1e3d17, 1],
      ['fillRoundedRect', -160, -44, 320, 100, 28],
      ['fillStyle', 0xf5c443, 1],
      ['fillRoundedRect', -160, -50, 320, 100, 28],
      ['lineStyle', 4, 0x1e3d17, 1],
      ['strokeRoundedRect', -160, -50, 320, 100, 28],
    ]);
    const p = recorder();
    expect(classic.drawButton(p, { w: 320, h: 100, fill: PALETTE.button, pressed: true })).toBe(6);
  });
});

describe('font candidates', () => {
  it('textStyle keeps the requested size and maps bold to a real weight', () => {
    for (const f of Object.values(FONTS)) {
      const s = classic.textStyle(34, {}, f);
      expect(s.fontSize).toBe('34px');
      expect(s.fontFamily.startsWith(`"${f.family}"`)).toBe(true);
      expect(s.fontFamily).toContain(FONT); // falls back to the current font
      expect(s.fontStyle).toBe(f.files.some((x) => x.weight === '700') ? 'bold' : 'normal');
    }
  });

  it.each(Object.values(FONTS).map((f) => [f.name, f]))('%s: self-hosted woff2 files and a free licence (OFL or Apache 2.0)', (_n, f) => {
    for (const { file } of f.files) {
      const p = path.join(ROOT, 'public/assets/fonts', file);
      expect(existsSync(p), file).toBe(true);
      expect(readFileSync(p).subarray(0, 4).toString('latin1')).toBe('wOF2');
      expect(statSync(p).size).toBeLessThan(60_000); // latin subset only
    }
    const slug = f.files[0].file.replace(/-latin-.*$/, '');
    const dir = path.join(ROOT, 'public/assets/fonts/licenses');
    const ofl = path.join(dir, `${slug}-OFL.txt`);
    const apache = path.join(dir, `${slug}-Apache-2.0.txt`);
    if (existsSync(apache)) {
      expect(readFileSync(apache, 'utf8')).toMatch(/Apache License\s+Version 2\.0/);
    } else {
      expect(readFileSync(ofl, 'utf8')).toMatch(/SIL Open Font License, Version 1\.1/);
    }
  });
});

describe('seeded shapes are deterministic', () => {
  it('hashString and rng repeat for the same input', () => {
    expect(hashString('Play again')).toBe(hashString('Play again'));
    expect(hashString('Play again')).not.toBe(hashString('Home'));
    const a = rng(42);
    const b = rng(42);
    const xs = Array.from({ length: 50 }, () => a());
    expect(Array.from({ length: 50 }, () => b())).toEqual(xs);
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
  });

  it('a wobbly outline is stable per seed and changes with the seed', () => {
    expect(inkBoxPoints(320, 100, 7)).toEqual(inkBoxPoints(320, 100, 7));
    expect(inkBoxPoints(320, 100, 7)).not.toEqual(inkBoxPoints(320, 100, 8));
  });

  it('wobble never moves a point more than its amplitude', () => {
    const base = roundedRectPoints(300, 100, 20);
    const moved = wobble(base, 3, 2.5);
    moved.forEach((p, i) => expect(Math.hypot(p.x - base[i].x, p.y - base[i].y)).toBeLessThanOrEqual(2.5 + 1e-9));
  });

  it('outlines stay inside their box (plus wobble)', () => {
    for (const p of roundedRectPoints(200, 80, [5, 10, 40, 0])) {
      expect(Math.abs(p.x)).toBeLessThanOrEqual(100 + 1e-9);
      expect(Math.abs(p.y)).toBeLessThanOrEqual(40 + 1e-9);
    }
    for (const p of tagPoints(200, 80)) {
      expect(Math.abs(p.x)).toBeLessThanOrEqual(100 + 1e-9);
      expect(Math.abs(p.y)).toBeLessThanOrEqual(40 + 1e-9);
    }
  });

  it('seeded tilts are in range, never flat, and repeat', () => {
    for (let s = 0; s < 200; s++) {
      const a = seededAngle(s, 2.4, 0.9);
      expect(Math.abs(a)).toBeGreaterThanOrEqual(0.9);
      expect(Math.abs(a)).toBeLessThanOrEqual(2.4);
      expect(seededAngle(s, 2.4, 0.9)).toBe(a);
    }
  });

  it('place rotates about the origin then moves', () => {
    const [p] = place([{ x: 10, y: 0 }], 5, 5, 90);
    expect(p.x).toBeCloseTo(5);
    expect(p.y).toBeCloseTo(15);
  });

  it('grain dots are seeded and inside the tile', () => {
    const d = grainDots(96, 100, 7);
    expect(grainDots(96, 100, 7)).toEqual(d);
    expect(d.every((p) => p.x >= 0 && p.x < 96 && p.y >= 0 && p.y < 96)).toBe(true);
  });
});

describe.each([
  ['ink', ink],
  ['riso', riso],
  ['sticker', sticker],
])('lo-fi style %s', (_name, style) => {
  it('draws every button state', () => {
    for (const state of [{}, { pressed: true }, { disabled: true }]) {
      const g = recorder();
      style.drawButton(g, { w: 320, h: 100, fill: PALETTE.button, seed: 5, ...state });
      expect(g.calls.length).toBeGreaterThan(2);
    }
  });

  it('marks the selected chip with more than colour (a check-mark badge)', () => {
    const hasCheck = (objs) => objs.some((o) => o.calls?.some((c) => c[0] === 'strokePath'));
    const chip = (on) => {
      const kept = [];
      const fill = on ? PALETTE.accentSoft : PALETTE.white;
      style.drawChip(fakeScene(), recorder(), { x: 0, y: 0, w: 200, h: 108, fill, on, kind: 'dog', seed: 1 }, (o) => (kept.push(o), o));
      return kept;
    };
    expect(hasCheck(chip(false))).toBe(false);
    expect(hasCheck(chip(true))).toBe(true);
  });

  it('draws the bubble, mute button and HUD without throwing', () => {
    expect(() => style.drawBubble(recorder(), { bw: 400, bh: 80, bottom: -200, tail: 18 })).not.toThrow();
    for (const muted of [true, false]) expect(() => style.drawMute(recorder(), { h: 52, muted, pressed: false })).not.toThrow();
    expect(() => style.hudBar(fakeScene(), recorder(), { timeText: fakeText(), scoreText: fakeText() })).not.toThrow();
  });

  it('keeps text sizes as asked (never shrinks UI text)', () => {
    expect(style.textStyle(34, {}, null).fontSize).toBe('34px');
  });
});

describe('HUD spacing for wider fonts', () => {
  // Width grows with the string length, like a real font would.
  const sized = (x, perChar) => {
    const t = fakeText();
    t.x = x;
    t.setText = (s) => ((t.text = s), (t.width = s.length * perChar), t);
    return t;
  };
  it('moves the score right when "Time 88" would touch "Boops 888"', () => {
    const time = sized(36, 30);
    const score = sized(200, 30);
    spreadHud(time, score, 44);
    expect(score.x - (9 * 30) / 2).toBeGreaterThanOrEqual(36 + 7 * 30 + 44);
  });
  it('never moves it left of where Sprint put it', () => {
    const score = sized(500, 10);
    spreadHud(sized(36, 10), score, 44);
    expect(score.x).toBe(500);
  });
  it('style 0 leaves the HUD alone when no font candidate is set', () => {
    const score = sized(200, 30);
    classic.hudBar(fakeScene(), recorder(), { timeText: sized(36, 30), scoreText: score, font: null });
    expect(score.x).toBe(200);
  });
});

describe('boil animation respects reduced motion', () => {
  it('only the ink style boils, and addButton skips it when reduced motion is on', () => {
    expect(ink.boilMs).toBeGreaterThan(0);
    expect(riso.boilMs).toBeUndefined();
    expect(sticker.boilMs).toBeUndefined();
    const src = readFileSync(path.join(ROOT, 'src/ui.js'), 'utf8');
    expect(src).toMatch(/style\.boilMs && !prefersReducedMotion\(\)/);
  });
});
