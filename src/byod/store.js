// Player dogs, saved only in this browser's IndexedDB. Nothing here touches the network.
import { MAX_PLAYER_DOGS, MAX_PHOTOS_PER_DOG } from '../config.js';
import { cleanName } from './names.js';

const DB_NAME = 'boopity';
const STORE = 'dogs';
const IMAGE_TYPES = new Set(['image/webp', 'image/jpeg', 'image/png']);

export class DogLimitError extends Error {
  constructor() {
    super(`You have ${MAX_PLAYER_DOGS} pets saved. Remove one first.`);
    this.name = 'DogLimitError';
  }
}
export class DogSaveError extends Error {
  constructor(cause) {
    const quota = cause?.name === 'QuotaExceededError';
    super(quota ? 'Your device is out of space for pet photos.' : "Couldn't save your pet on this device.");
    this.name = 'DogSaveError';
    this.cause = cause;
  }
}

const inUnit = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;

/**
 * Check and copy what save() is given. Only re-encoded image Blobs are accepted: never a
 * File (the picked original can carry EXIF/GPS). Throws a TypeError describing the problem.
 */
export function checkDogInput({ name, photos } = {}) {
  if (!Array.isArray(photos) || photos.length < 1 || photos.length > MAX_PHOTOS_PER_DOG) {
    throw new TypeError(`a dog needs 1 to ${MAX_PHOTOS_PER_DOG} photos`);
  }
  const clean = photos.map((p, i) => {
    const { blob, nose } = p ?? {};
    if (typeof Blob === 'undefined' || !(blob instanceof Blob)) throw new TypeError(`photo ${i + 1}: not a Blob`);
    if (typeof File !== 'undefined' && blob instanceof File) {
      throw new TypeError(`photo ${i + 1}: an original File is never stored (re-encode it first)`);
    }
    if (!IMAGE_TYPES.has(blob.type)) throw new TypeError(`photo ${i + 1}: type "${blob.type}" is not allowed`);
    if (!nose || !inUnit(nose.x) || !inUnit(nose.y) || !inUnit(nose.r) || nose.r === 0) {
      throw new TypeError(`photo ${i + 1}: nose must be x, y, r from 0 to 1 (r above 0)`);
    }
    return { blob, nose: { x: nose.x, y: nose.y, r: nose.r } };
  });
  return { name: cleanName(name), photos: clean };
}

const req = (r) =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

const defaultPersist = () => globalThis.navigator?.storage?.persist?.();

export function createDogStore(idb = globalThis.indexedDB, { persist = defaultPersist } = {}) {
  let dbPromise = null;
  const db = () => {
    if (!idb) return Promise.reject(new Error('IndexedDB is not available'));
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        let open;
        try {
          open = idb.open(DB_NAME, 1);
        } catch (e) {
          reject(e);
          return;
        }
        open.onupgradeneeded = () => open.result.createObjectStore(STORE, { keyPath: 'id' });
        open.onblocked = () => reject(new Error('The dog storage is busy in another tab'));
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const d = open.result;
          // Another tab wants a newer version: step aside and reopen next time.
          d.onversionchange = () => {
            d.close();
            dbPromise = null;
          };
          d.onclose = () => {
            dbPromise = null;
          };
          resolve(d);
        };
      });
      // Don't cache a failed open: the next call tries again.
      dbPromise.catch(() => {
        dbPromise = null;
      });
    }
    return dbPromise;
  };

  /** One transaction. fn(store, abort) returns the request whose result to resolve with. */
  const tx = async (mode, fn) => {
    const d = await db();
    return new Promise((resolve, reject) => {
      let t;
      try {
        t = d.transaction(STORE, mode);
      } catch (e) {
        dbPromise = null; // e.g. the connection was closed
        reject(e);
        return;
      }
      let reason = null;
      const abort = (why) => {
        reason = why;
        t.abort();
      };
      let r;
      try {
        r = fn(t.objectStore(STORE), abort);
      } catch (e) {
        abort(e);
      }
      t.oncomplete = () => resolve(r?.result);
      // A failed request aborts the transaction, so onabort sees every failure once.
      t.onabort = () => reject(reason ?? t.error ?? new Error('Transaction aborted'));
    });
  };

  const store = {
    async list() {
      try {
        const all = await tx('readonly', (s) => s.getAll());
        return (all ?? []).sort((a, b) => a.createdAt - b.createdAt);
      } catch (e) {
        console.warn('Could not read saved dogs', e);
        return [];
      }
    },
    async count() {
      try {
        return (await tx('readonly', (s) => s.count())) ?? 0;
      } catch {
        return 0;
      }
    },
    async canAdd() {
      return (await store.count()) < MAX_PLAYER_DOGS;
    },
    /**
     * Save { name, photos: [{ blob, nose }] }. Returns the saved record.
     * The limit check and the write happen in one transaction, so two saves at once can
     * never make a sixth dog. Throws DogLimitError or DogSaveError.
     */
    async save(input) {
      let clean;
      try {
        clean = checkDogInput(input);
      } catch (e) {
        throw new DogSaveError(e);
      }
      const record = {
        id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
        name: clean.name,
        photos: clean.photos,
        createdAt: Date.now(),
      };
      const limit = new DogLimitError();
      let wasEmpty = false;
      try {
        await tx('readwrite', (s, abort) => {
          const c = s.count();
          c.onsuccess = () => {
            if (c.result >= MAX_PLAYER_DOGS) return abort(limit);
            wasEmpty = c.result === 0;
            s.put(record);
          };
          return null;
        });
      } catch (e) {
        throw e === limit ? limit : new DogSaveError(e);
      }
      if (wasEmpty) {
        // Ask the browser not to evict saved dogs. Optional; failures don't matter.
        try {
          Promise.resolve(persist?.()).catch(() => {});
        } catch {
          /* ignore */
        }
      }
      return record;
    },
    async remove(id) {
      await tx('readwrite', (s) => s.delete(id));
    },
  };
  return store;
}
