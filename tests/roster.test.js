import { describe, it, expect } from 'vitest';
import { loadRoster, chooseDog, nextPhotoIndex, RANDOM } from '../src/data/roster.js';
import { cleanName } from '../src/byod/names.js';

const builtIn = {
  dogs: [{ id: 'tek', name: 'Tek', owner: 'A', consent: true, photos: [{ key: 't1', src: 't1.webp', nose: { x: 0.5, y: 0.5, r: 0.1 } }] }],
};
const blob = { size: 10, type: 'image/webp' };
const saved = (o = {}) => ({ id: 'abc', name: 'Rex', photos: [{ blob, nose: { x: 0.4, y: 0.6, r: 0.08 } }], createdAt: 1, ...o });

describe('loadRoster', () => {
  it('merges built-in and device dogs into one shape', () => {
    const { dogs } = loadRoster(builtIn, [saved()]);
    expect(dogs.map((d) => d.id)).toEqual(['tek', 'user:abc']);
    const rex = dogs[1];
    expect(rex.source).toBe('device');
    expect(rex.photos[0]).toMatchObject({ key: 'user-abc-0', blob, nose: { x: 0.4, y: 0.6, r: 0.08 } });
  });
  it('skips an invalid device dog instead of crashing', () => {
    const { dogs, problems } = loadRoster(builtIn, [saved({ photos: [{ blob, nose: { x: 3, y: 0, r: 0.1 } }] })]);
    expect(dogs.map((d) => d.id)).toEqual(['tek']);
    expect(problems.length).toBeGreaterThan(0);
  });
  it('copes with no data', () => {
    expect(loadRoster(undefined, []).dogs).toEqual([]);
  });
});

describe('chooseDog', () => {
  const dogs = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  it('uses the selected dog', () => expect(chooseDog(dogs, 'b').id).toBe('b'));
  it('random picks from all dogs', () => {
    expect(chooseDog(dogs, RANDOM, () => 0).id).toBe('a');
    expect(chooseDog(dogs, RANDOM, () => 0.99).id).toBe('c');
  });
  it('falls back to random when the selected dog was deleted', () => {
    expect(chooseDog(dogs, 'user:gone', () => 0.5).id).toBe('b');
  });
  it('returns null with no dogs', () => expect(chooseDog([], RANDOM)).toBeNull());
});

describe('nextPhotoIndex', () => {
  it('always returns a different photo when there are several', () => {
    for (let i = 0; i < 50; i++) expect(nextPhotoIndex(4, 2, Math.random)).not.toBe(2);
  });
  it('stays on 0 with one photo', () => expect(nextPhotoIndex(1, 0)).toBe(0));
});

describe('cleanName', () => {
  it('defaults to "Your dog"', () => {
    expect(cleanName('')).toBe('Your dog');
    expect(cleanName('   ')).toBe('Your dog');
  });
  it('caps at 20 characters without splitting emoji', () => {
    expect(cleanName('a'.repeat(30))).toHaveLength(20);
    expect(Array.from(cleanName('🐶'.repeat(25)))).toHaveLength(20);
  });
  it('keeps markup characters as literal text', () => {
    expect(cleanName('<b>Rex</b>')).toBe('<b>Rex</b>');
  });
  it('strips control characters', () => expect(cleanName('Re\u0000x\n')).toBe('Rex'));
});
