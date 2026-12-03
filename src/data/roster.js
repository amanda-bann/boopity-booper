import { validateDogs } from './validate.js';

/** Turn a dog saved on the device into the same shape as a built-in dog. */
export function deviceDogToEntry(saved) {
  return {
    id: `user:${saved.id}`,
    name: saved.name,
    owner: 'you',
    consent: true, // the player added their own dog
    source: 'device',
    photos: (saved.photos || []).map((p, i) => ({
      key: `user-${saved.id}-${i}`,
      blob: p.blob,
      nose: p.nose,
    })),
  };
}

/**
 * Merge built-in dogs (dogs.json) with dogs saved on this device. Both go through
 * the same validation; anything invalid is skipped and reported, never thrown.
 */
export function loadRoster(builtIn, deviceDogs = []) {
  const builtInEntries = (builtIn?.dogs || []).map((d) => ({ ...d, source: 'built-in' }));
  const deviceEntries = deviceDogs.map(deviceDogToEntry);
  const { dogs, problems } = validateDogs([...builtInEntries, ...deviceEntries]);
  return { dogs, problems };
}

export const RANDOM = 'random';

/** Pick the dog for a round. `selection` is a dog id or RANDOM. */
export function chooseDog(dogs, selection, rng = Math.random) {
  if (!dogs.length) return null;
  if (selection && selection !== RANDOM) {
    const found = dogs.find((d) => d.id === selection);
    if (found) return found;
  }
  return dogs[Math.floor(rng() * dogs.length) % dogs.length];
}

/** Pick a different photo index when there is more than one. */
export function nextPhotoIndex(count, current, rng = Math.random) {
  if (count <= 1) return 0;
  const step = 1 + Math.floor(rng() * (count - 1));
  return (current + step) % count;
}
