// QA: dog-roster and bring-your-own-dog scenarios that the existing tests don't pin down.
//
// Beta-release checks (Snorri present, real cut-outs instead of placeholders) are skipped
// in a normal `npm test` and run with:  QA_BETA=1 npm test
import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { readdirSync, existsSync } from 'node:fs';
import sharp from 'sharp';
import dogsJson from '../src/data/dogs.json';
import { loadRoster, chooseDog, nextPhotoIndex, RANDOM } from '../src/data/roster.js';
import { validateDogs } from '../src/data/validate.js';
import { cleanName } from '../src/byod/names.js';
import { DogLimitError, DogSaveError } from '../src/byod/store.js';
import { MAX_PLAYER_DOGS, NAME_MAX_CHARS, DEFAULT_DOG_NAME } from '../src/config.js';

const BETA = process.env.QA_BETA === '1';
const blob = { size: 10, type: 'image/webp' };
const nose = { x: 0.5, y: 0.5, r: 0.1 };
const builtIn = {
  dogs: [
    { id: 'tek', name: 'Tek', owner: 'A', consent: true, photos: ['t1', 't2', 't3'].map((k) => ({ key: k, src: `${k}.webp`, nose })) },
    { id: 'snorri', name: 'Snorri', owner: 'B', consent: true, photos: ['s1', 's2', 's3', 's4'].map((k) => ({ key: k, src: `${k}.webp`, nose })) },
  ],
};
const saved = (id, name = 'Rex') => ({ id, name, photos: [{ blob, nose }], createdAt: 1 });

describe('dog-roster: Random dog uses only one dog for the whole round', () => {
  const { dogs } = loadRoster(builtIn, [saved('abc')]);

  it('Random can pick any built-in dog or a player dog', () => {
    const ids = new Set();
    for (let i = 0; i < dogs.length; i++) ids.add(chooseDog(dogs, RANDOM, () => (i + 0.5) / dogs.length).id);
    expect([...ids].sort()).toEqual(['snorri', 'tek', 'user:abc']);
  });

  it('every photo shown during a Random round belongs to the chosen dog', () => {
    for (let trial = 0; trial < 30; trial++) {
      const dog = chooseDog(dogs, RANDOM);
      const own = new Set(dog.photos.map((p) => p.key));
      let idx = 0;
      for (let swap = 0; swap < 100; swap++) {
        idx = nextPhotoIndex(dog.photos.length, idx);
        expect(idx).toBeGreaterThanOrEqual(0);
        expect(idx).toBeLessThan(dog.photos.length);
        expect(own.has(dog.photos[idx].key)).toBe(true);
      }
    }
  });

  it('a one-photo player dog never swaps to another dog\'s photo', () => {
    const rex = dogs.find((d) => d.id === 'user:abc');
    for (let i = 0; i < 20; i++) expect(nextPhotoIndex(rex.photos.length, 0)).toBe(0);
  });
});

describe('dog-roster: dogs.json photo-count bounds and data', () => {
  const { dogs } = validateDogs(dogsJson.dogs);

  it.each(dogsJson.dogs.map((d) => [d.name, d]))('%s has 3 to 8 photos', (_n, d) => {
    expect(d.photos.length).toBeGreaterThanOrEqual(3);
    expect(d.photos.length).toBeLessThanOrEqual(8);
  });

  it('every built-in dog records owner consent and an owner', () => {
    for (const d of dogsJson.dogs) {
      expect(d.consent).toBe(true);
      expect(typeof d.owner === 'string' && d.owner.length > 0).toBe(true);
    }
  });

  it('every image in public/assets/dogs belongs to a consented dog in dogs.json (no orphan photos)', () => {
    const dir = path.resolve('public/assets/dogs');
    const files = existsSync(dir) ? readdirSync(dir, { recursive: true }).filter((f) => /\.(webp|png|jpe?g|heic|avif|gif)$/i.test(f)) : [];
    const consented = new Set(
      dogsJson.dogs.filter((d) => d.consent === true).flatMap((d) => d.photos.map((p) => path.normalize(p.src))),
    );
    for (const f of files) expect(consented.has(path.normalize(path.join('assets/dogs', f))), f).toBe(true);
  });

  it('every built-in photo is WebP', () => {
    for (const d of dogs) for (const p of d.photos) expect(p.src).toMatch(/\.webp$/);
  });

  it.skipIf(!BETA)('beta roster: Tek and Snorri are both present', () => {
    expect(dogs.map((d) => d.id).sort()).toEqual(expect.arrayContaining(['snorri', 'tek']));
  });

  it.skipIf(!BETA)('beta roster: no placeholder photos remain', () => {
    for (const d of dogs) for (const p of d.photos) expect(p.key, p.src).not.toMatch(/placeholder/);
  });

  it.skipIf(!BETA)('beta roster: every built-in photo is a cut-out with a transparent background', async () => {
    for (const d of dogs) {
      for (const p of d.photos) {
        const { data, info } = await sharp(path.resolve('public', p.src)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        let clear = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] === 0) clear++;
        expect(clear / (info.width * info.height), `${p.src} transparent share`).toBeGreaterThan(0.05);
      }
    }
  });
});

describe('bring-your-own-dog: name with markup characters', () => {
  const tricky = ['<b>Rex</b>', '<script>x</script>', '<img src=x onerror=1>', '&amp; Fido', '{{name}}', '${dog}'];

  it.each(tricky.map((t) => [t]))('%s is kept as literal text all the way into the roster', (raw) => {
    const name = cleanName(raw);
    expect(name).toBe(Array.from(raw).slice(0, NAME_MAX_CHARS).join('').trim());
    const { dogs } = loadRoster({ dogs: [] }, [saved('x1', name)]);
    expect(dogs[0].name).toBe(name);
  });

  it('`<b>Rex</b>` survives cleaning unchanged (10 chars, under the 20-char cap)', () => {
    expect(cleanName('<b>Rex</b>')).toBe('<b>Rex</b>');
  });

  it('a name that is only spaces and control characters becomes the default', () => {
    expect(cleanName('\u0000 \t \n')).toBe(DEFAULT_DOG_NAME);
    expect(DEFAULT_DOG_NAME).toBe('Your pet');
  });
});

describe('bring-your-own-dog: saving tells the player instead of failing silently', () => {
  it('the sixth-pet message asks the player to remove one first', () => {
    const e = new DogLimitError();
    expect(e.message).toMatch(new RegExp(`${MAX_PLAYER_DOGS} pets`));
    expect(e.message).toMatch(/remove one first/i);
  });
  it('a quota error gets a friendly out-of-space message', () => {
    const quota = Object.assign(new Error('quota'), { name: 'QuotaExceededError' });
    expect(new DogSaveError(quota).message).toMatch(/out of space/i);
  });
  it('any other save error still gets a friendly message', () => {
    expect(new DogSaveError(new Error('boom')).message).toMatch(/couldn't save/i);
  });
});
