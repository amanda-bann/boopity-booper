import { describe, it, expect, beforeEach, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { createDogStore, DogLimitError, DogSaveError } from '../src/byod/store.js';
import { MAX_PLAYER_DOGS } from '../src/config.js';

const photo = () => ({ blob: new Blob(['x'], { type: 'image/webp' }), nose: { x: 0.5, y: 0.5, r: 0.1 } });
let store;
beforeEach(() => {
  store = createDogStore(new IDBFactory());
});

describe('dog store', () => {
  it('saves, lists and deletes', async () => {
    const saved = await store.save({ name: 'Rex', photos: [photo()] });
    let all = await store.list();
    expect(all.map((d) => d.name)).toEqual(['Rex']);
    expect(all[0].photos[0].nose).toEqual({ x: 0.5, y: 0.5, r: 0.1 });
    await store.remove(saved.id);
    all = await store.list();
    expect(all).toEqual([]);
  });
  it(`keeps at most ${MAX_PLAYER_DOGS} pets`, async () => {
    for (let i = 0; i < MAX_PLAYER_DOGS; i++) await store.save({ name: `D${i}`, photos: [photo()] });
    expect(await store.canAdd()).toBe(false);
    await expect(store.save({ name: 'One too many', photos: [photo()] })).rejects.toBeInstanceOf(DogLimitError);
    expect(await store.count()).toBe(MAX_PLAYER_DOGS);
  });
  it('a reopened store still has the dog (return visit)', async () => {
    const idb = new IDBFactory();
    await createDogStore(idb).save({ name: 'Rex', photos: [photo()] });
    expect((await createDogStore(idb).list()).map((d) => d.name)).toEqual(['Rex']);
  });
  it('without IndexedDB, list is empty instead of crashing', async () => {
    expect(await createDogStore(undefined).list()).toEqual([]);
  });
});

describe('dog store: input checks (security review)', () => {
  const nose = { x: 0.5, y: 0.5, r: 0.1 };
  it('never stores an original File', async () => {
    const file = new File(['exif'], 'IMG_0001.jpg', { type: 'image/jpeg' });
    await expect(store.save({ name: 'Rex', photos: [{ blob: file, nose }] })).rejects.toBeInstanceOf(DogSaveError);
    expect(await store.count()).toBe(0);
  });
  it('allows only WebP, JPEG and PNG blobs', async () => {
    for (const type of ['image/webp', 'image/jpeg', 'image/png']) {
      const s = createDogStore(new IDBFactory());
      await expect(s.save({ name: 'Ok', photos: [{ blob: new Blob(['x'], { type }), nose }] })).resolves.toBeTruthy();
    }
    for (const type of ['image/svg+xml', 'text/html', '']) {
      await expect(
        store.save({ name: 'Bad', photos: [{ blob: new Blob(['x'], { type }), nose }] }),
      ).rejects.toBeInstanceOf(DogSaveError);
    }
    await expect(store.save({ name: 'Bad', photos: [{ blob: 'not a blob', nose }] })).rejects.toBeInstanceOf(DogSaveError);
  });
  it('checks the nose is 0-1 with r above 0', async () => {
    for (const bad of [null, { x: 2, y: 0.5, r: 0.1 }, { x: 0.5, y: -0.1, r: 0.1 }, { x: 0.5, y: 0.5, r: 0 }, { x: NaN, y: 0.5, r: 0.1 }]) {
      await expect(store.save({ name: 'Rex', photos: [{ ...photo(), nose: bad }] })).rejects.toBeInstanceOf(DogSaveError);
    }
  });
  it('needs exactly one photo in the beta', async () => {
    await expect(store.save({ name: 'Rex', photos: [] })).rejects.toBeInstanceOf(DogSaveError);
    await expect(store.save({ name: 'Rex', photos: [photo(), photo()] })).rejects.toBeInstanceOf(DogSaveError);
  });
  it('cleans the name', async () => {
    const saved = await store.save({ name: '  ‮Rex\u0007  ', photos: [photo()] });
    expect(saved.name).toBe('Rex');
    expect((await store.list())[0].name).toBe('Rex');
    const blank = await store.save({ name: '   ', photos: [photo()] });
    expect(blank.name).toBe('Your pet');
  });
  it('stores only blob and nose for each photo', async () => {
    await store.save({ name: 'Rex', photos: [{ ...photo(), extra: 'x', src: 'https://example.com' }] });
    expect(Object.keys((await store.list())[0].photos[0]).sort()).toEqual(['blob', 'nose']);
  });
});

describe('dog store: one transaction for the limit', () => {
  it('parallel saves never go over the limit', async () => {
    for (let i = 0; i < MAX_PLAYER_DOGS - 1; i++) await store.save({ name: `D${i}`, photos: [photo()] });
    const results = await Promise.allSettled([
      store.save({ name: 'A', photos: [photo()] }),
      store.save({ name: 'B', photos: [photo()] }),
      store.save({ name: 'C', photos: [photo()] }),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.reason instanceof DogLimitError)).toHaveLength(2);
    expect(await store.count()).toBe(MAX_PLAYER_DOGS);
  });
});

describe('dog store: opening the database', () => {
  it('does not cache a failed open', async () => {
    const real = new IDBFactory();
    let calls = 0;
    const flaky = {
      open: (...a) => {
        calls++;
        if (calls === 1) throw new Error('SecurityError');
        return real.open(...a);
      },
    };
    const s = createDogStore(flaky);
    expect(await s.list()).toEqual([]); // first open failed: empty, not a crash
    await s.save({ name: 'Rex', photos: [photo()] }); // second call opens again
    expect((await s.list()).map((d) => d.name)).toEqual(['Rex']);
  });
  it('save without IndexedDB is a DogSaveError, not an unhandled rejection', async () => {
    await expect(createDogStore(undefined).save({ name: 'Rex', photos: [photo()] })).rejects.toBeInstanceOf(DogSaveError);
  });
  it('asks for persistent storage after the first save only, ignoring failures', async () => {
    const persist = vi.fn(() => Promise.reject(new Error('no')));
    const s = createDogStore(new IDBFactory(), { persist });
    await s.save({ name: 'A', photos: [photo()] });
    await s.save({ name: 'B', photos: [photo()] });
    expect(persist).toHaveBeenCalledTimes(1);
  });
});
