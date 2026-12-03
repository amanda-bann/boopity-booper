import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { validateDog, validateDogs } from '../src/data/validate.js';
import dogsJson from '../src/data/dogs.json';

const photo = (o = {}) => ({ key: 'a', src: 'assets/dogs/a.webp', nose: { x: 0.5, y: 0.5, r: 0.1 }, ...o });
const dog = (o = {}) => ({ id: 'rex', name: 'Rex', owner: 'Sam', consent: true, photos: [photo()], ...o });

describe('validateDog', () => {
  it('accepts a good dog', () => {
    const { dog: d, problems } = validateDog(dog());
    expect(problems).toEqual([]);
    expect(d.photos).toHaveLength(1);
  });
  it('drops a photo with a missing nose and reports it', () => {
    const { dog: d, problems } = validateDog(dog({ photos: [photo(), photo({ key: 'b', nose: undefined })] }));
    expect(d.photos.map((p) => p.key)).toEqual(['a']);
    expect(problems.join()).toMatch(/photo 2: missing nose/);
  });
  it('drops out-of-range values', () => {
    for (const nose of [{ x: 1.2, y: 0.5, r: 0.1 }, { x: 0.5, y: -0.1, r: 0.1 }, { x: 0.5, y: 0.5, r: 0 }, { x: '0.5', y: 0.5, r: 0.1 }]) {
      const { dog: d, problems } = validateDog(dog({ photos: [photo({ nose })] }));
      expect(d).toBeNull();
      expect(problems.length).toBeGreaterThan(0);
    }
  });
  it('rejects a dog without consent', () => {
    expect(validateDog(dog({ consent: false })).dog).toBeNull();
    expect(validateDog(dog({ consent: undefined })).problems.join()).toMatch(/consent/);
  });
  it('rejects missing names and ids', () => {
    expect(validateDog(dog({ name: '' })).dog).toBeNull();
    expect(validateDog(dog({ id: undefined })).dog).toBeNull();
  });
  it('never throws on junk', () => {
    expect(() => validateDogs([null, 3, 'x', {}, { photos: 'no' }])).not.toThrow();
    expect(validateDogs('nope').dogs).toEqual([]);
  });
  it('rejects duplicate ids', () => {
    const { dogs, problems } = validateDogs([dog(), dog()]);
    expect(dogs).toHaveLength(1);
    expect(problems.join()).toMatch(/duplicate/);
  });
});

describe('src/data/dogs.json (build check)', () => {
  const { dogs, problems } = validateDogs(dogsJson.dogs);
  it('has no invalid entries', () => {
    expect(problems).toEqual([]);
    expect(dogs.length).toBe(dogsJson.dogs.length);
  });
  it('every photo file exists in public/', () => {
    for (const d of dogs) for (const p of d.photos) {
      expect(existsSync(path.resolve('public', p.src)), p.src).toBe(true);
    }
  });
  it('photo keys are unique', () => {
    const keys = dogs.flatMap((d) => d.photos.map((p) => p.key));
    expect(new Set(keys).size).toBe(keys.length);
  });
});
