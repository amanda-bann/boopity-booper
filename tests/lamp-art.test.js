// npm run lamp (scripts/lamp.mjs): the glass outline and the generated reflection streaks.
import { describe, it, expect } from 'vitest';
import { glassProfile, reflectionStreaks } from '../scripts/lamp.mjs';
import { OPTIONAL_SOUNDS, GAME_SOUNDS, TARGETS } from '../scripts/sounds.mjs';

describe('glassProfile', () => {
  it('finds the glass rows and edges, widened by grow', () => {
    const w = 10, h = 12, a = new Uint8Array(w * h);
    for (let y = 2; y <= 9; y++) for (let x = 3; x <= 6; x++) a[y * w + x] = 255;
    const p = glassProfile(a, w, h, { step: 1, grow: 1 });
    expect(p.top).toBe(2);
    expect(p.bottom).toBe(9);
    expect(p.rows[0]).toEqual([2, 2, 7]);
    expect(p.rows.length).toBe(8);
  });

  it('never widens past the image edge', () => {
    const w = 8, h = 4, a = new Uint8Array(w * h).fill(255);
    const p = glassProfile(a, w, h, { step: 1, grow: 3 });
    for (const [, left, right] of p.rows) {
      expect(left).toBe(0);
      expect(right).toBe(w - 1);
    }
  });

  it('ignores faint pixels under the threshold', () => {
    const w = 6, h = 8, a = new Uint8Array(w * h).fill(100);
    for (let x = 1; x <= 4; x++) a[5 * w + x] = 255;
    const p = glassProfile(a, w, h, { step: 1, grow: 0 });
    expect(p.top).toBe(5);
    expect(p.bottom).toBe(5);
    expect(p.rows).toEqual([[5, 1, 4]]);
  });
});

describe('reflectionStreaks', () => {
  it('generates three soft white reflection streaks inside the glass', () => {
    const s = reflectionStreaks({ top: 0, bottom: 10, rows: [[0, 0, 9]] });
    expect(s).toHaveLength(3);
    for (const { frac, widthFrac } of s) {
      expect(frac).toBeGreaterThanOrEqual(0);
      expect(frac).toBeLessThanOrEqual(1);
      expect(frac + widthFrac).toBeLessThanOrEqual(1);
    }
    expect(s.map((x) => x.alpha)).toEqual([0.45, 0.3, 0.2]);
  });
});

describe('bloop sound slot', () => {
  it('is optional: processed by npm run sounds, but not required to ship', () => {
    expect(OPTIONAL_SOUNDS).toContain('bloop');
    expect(GAME_SOUNDS).toEqual(['boop', 'sneeze']);
    expect(TARGETS.bloop).toBe(-6);
  });
});
