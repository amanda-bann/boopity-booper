// The UI look (src/theme/): die-cut stickers with Nunito for everyone, self-hosted, and
// the seeded shape helpers are deterministic.
import { describe, it, expect } from 'vitest';
import { TAGLINE_FONT } from '../src/theme/tagline.js';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { theme, loadUiFont } from '../src/theme/index.js';
import { sticker } from '../src/theme/sticker.js';
import { NUNITO, loadFont } from '../src/theme/fonts.js';
import { hashString, rng, seededAngle, roundedRectPoints, tagPoints, place } from '../src/theme/shapes.js';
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

describe('the look', () => {
  it('is the die-cut sticker style with Nunito, for everyone (no dev flags)', () => {
    expect(theme().style).toBe(sticker);
    expect(theme().font).toBe(NUNITO);
    expect(Object.isFrozen(theme())).toBe(true);
  });

  it('UI text uses Nunito first and falls back to the system stack', () => {
    expect(textStyle(38)).toEqual({ fontFamily: `"Nunito", ${FONT}`, fontSize: '38px', color: PALETTE.text, fontStyle: 'bold' });
    expect(textStyle(34, { fontStyle: 'normal', align: 'center' })).toEqual({
      fontFamily: `"Nunito", ${FONT}`,
      fontSize: '34px',
      color: PALETTE.text,
      fontStyle: 'normal',
      align: 'center',
    });
  });

  it('with no FontFace (tests, very old browsers) the font load resolves false and never blocks', async () => {
    expect(typeof FontFace).toBe('undefined');
    await expect(loadUiFont('/')).resolves.toBe(false);
    await expect(loadFont(null)).resolves.toBe(false);
  });

  it('the ?ui and ?font dev flags are gone (explorations live at git tag ui-exploration-dec4)', () => {
    const boot = readFileSync(path.join(ROOT, 'src/scenes/Boot.js'), 'utf8');
    expect(boot).toMatch(/loadUiFont\(/);
    expect(boot).not.toMatch(/\?ui=|initTheme/);
  });
});

describe('Nunito is self-hosted, small and free to ship', () => {
  it('has a real 400 and 700 (so bold is never faked)', () => {
    expect(NUNITO.files.map((f) => f.weight)).toEqual(['400', '700']);
    expect(NUNITO.bold).toBe('bold');
  });

  it.each(NUNITO.files.map((f) => [f.file]))('%s is a latin-subset woff2', (file) => {
    const p = path.join(ROOT, 'public/assets/fonts', file);
    expect(existsSync(p), file).toBe(true);
    expect(readFileSync(p).subarray(0, 4).toString('latin1')).toBe('wOF2');
    expect(statSync(p).size).toBeLessThan(60_000);
  });

  it('ships its OFL licence, and no fonts it does not use', () => {
    const lic = readFileSync(path.join(ROOT, 'public/assets/fonts/licenses/nunito-OFL.txt'), 'utf8');
    expect(lic).toMatch(/SIL Open Font License, Version 1\.1/);
    const shipped = readdirSync(path.join(ROOT, 'public/assets/fonts')).filter((f) => f.endsWith('.woff2'));
    expect(shipped.sort()).toEqual([...NUNITO.files.map((f) => f.file), TAGLINE_FONT.file].sort());
  });

  it('the tagline font (Allura) ships its OFL licence and is small', () => {
    const lic = readFileSync(path.join(ROOT, 'public/assets/fonts/licenses/allura-OFL.txt'), 'utf8');
    expect(lic).toMatch(/SIL Open Font License, Version 1\.1/);
    expect(statSync(path.join(ROOT, 'public/assets/fonts', TAGLINE_FONT.file)).size).toBeLessThan(60_000);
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

  it('outlines stay inside their box', () => {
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

});

describe.each([['sticker', sticker]])('%s style', (_name, style) => {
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
});
