import { describe, it, expect } from 'vitest';
import { TEXT_PAIRS } from '../src/palette.js';

const lin = (c) => {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
};
export const contrast = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe('WCAG AA text contrast (4.5:1)', () => {
  it.each(TEXT_PAIRS.map((p) => [p.name, p]))('%s', (_n, p) => {
    expect(contrast(p.fg, p.bg)).toBeGreaterThanOrEqual(4.5);
  });
});

import { PALETTE_OPTIONS, textPairsFor } from '../src/palette.js';

describe('every palette option passes WCAG AA', () => {
  const cases = Object.entries(PALETTE_OPTIONS).flatMap(([id, opt]) =>
    textPairsFor(opt.colors ?? opt.palette ?? opt).map((p) => [`palette ${id}: ${p.name}`, p]),
  );
  it.each(cases)('%s', (_n, p) => expect(contrast(p.fg, p.bg)).toBeGreaterThanOrEqual(4.5));
});
