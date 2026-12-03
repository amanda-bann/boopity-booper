import { describe, it, expect } from 'vitest';
import { formatNoseExport, roundNose } from '../src/byod/noseExport.js';
import { validatePhoto } from '../src/data/validate.js';

describe('nose export (dev tool)', () => {
  it('rounds to 3 decimals and stays valid for dogs.json', () => {
    const n = roundNose({ x: 0.123456, y: 1.2, r: 0 });
    expect(n).toEqual({ x: 0.123, y: 1, r: 0.001 });
    expect(validatePhoto({ key: 'k', src: 's', nose: n })).toEqual([]);
  });
  it('formats parseable entries and skips unmarked photos', () => {
    const json = formatNoseExport([
      { key: 'tek-1', nose: { x: 0.5, y: 0.6, r: 0.075 } },
      { key: 'tek-2', nose: null },
    ]);
    expect(JSON.parse(json)).toEqual([{ key: 'tek-1', nose: { x: 0.5, y: 0.6, r: 0.075 } }]);
  });
});
