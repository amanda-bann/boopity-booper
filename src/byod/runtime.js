// Glue between the device store, the roster and Phaser textures.
import builtIn from '../data/dogs.json';
import { loadRoster } from '../data/roster.js';
import { createDogStore } from './store.js';

export const dogStore = createDogStore();

/** Add a texture from a Blob through a blob: URL (allowed by the CSP's img-src blob:). */
export function addBlobTexture(scene, key, blob) {
  return new Promise((resolve, reject) => {
    if (scene.textures.exists(key)) return resolve(key);
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      scene.textures.addImage(key, img);
      URL.revokeObjectURL(url);
      resolve(key);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

/**
 * Rebuild the roster from dogs.json + this device's dogs, make textures for the
 * device photos, and store it in the registry as 'roster'. Dogs whose photo cannot
 * be decoded are skipped.
 */
export async function refreshRoster(scene) {
  const saved = await dogStore.list();
  const { dogs, problems } = loadRoster(builtIn, saved);
  // Drop textures of player dogs that were deleted (keys look like user-<id>-<n>).
  const keep = new Set(dogs.flatMap((d) => d.photos.map((p) => p.key)));
  for (const key of scene.textures.getTextureKeys()) {
    if (key.startsWith('user-') && !keep.has(key)) scene.textures.remove(key);
  }
  if (problems.length) console.warn('Dog data problems (skipped):\n' + problems.join('\n'));
  const usable = [];
  for (const dog of dogs) {
    if (dog.source !== 'device') {
      if (dog.photos.every((p) => scene.textures.exists(p.key))) usable.push(dog);
      continue;
    }
    try {
      for (const p of dog.photos) await addBlobTexture(scene, p.key, p.blob);
      usable.push(dog);
    } catch (e) {
      console.warn(`Could not load the photo for ${dog.name}; skipping it`, e);
    }
  }
  scene.registry.set('roster', usable);
  return usable;
}
