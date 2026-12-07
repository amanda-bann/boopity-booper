// Glue between the device store, the roster and Phaser textures.
import builtIn from '../data/dogs.json';
import { loadRoster } from '../data/roster.js';
import { createDogStore } from './store.js';

export const dogStore = createDogStore();

// A player's pet is a round "bubble" with a soft feathered edge, like the built-in dogs'
// cut-outs (Amanda, Dec 6). The feather is this fraction of the bubble's radius.
export const BUBBLE_FEATHER = 0.09;

/**
 * Draw `img` into a canvas the same size, keeping only a round bubble (an oval for photos that
 * aren't square, e.g. pets saved before the round crop) that fades out at its edge. Same size,
 * so nose positions (fractions of the image) don't move. Returns null without a 2D canvas.
 */
export function bubbleCanvas(img, doc = typeof document !== 'undefined' ? document : null) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const c = doc?.createElement?.('canvas');
  const ctx = c?.getContext?.('2d');
  if (!ctx || !w || !h) return null;
  c.width = w;
  c.height = h;
  ctx.drawImage(img, 0, 0, w, h);
  ctx.globalCompositeOperation = 'destination-in';
  const r = Math.min(w, h) / 2;
  ctx.translate(w / 2, h / 2);
  ctx.scale(w / (2 * r), h / (2 * r)); // a circle for square photos, an oval otherwise
  const g = ctx.createRadialGradient(0, 0, r * (1 - BUBBLE_FEATHER), 0, 0, r);
  g.addColorStop(0, 'rgba(0, 0, 0, 1)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  return c;
}

/**
 * Add a texture from a Blob through a blob: URL (allowed by the CSP's img-src blob:).
 * bubble: true makes it a round pet bubble (game and nose screen); the crop screen keeps the whole photo.
 */
export function addBlobTexture(scene, key, blob, { bubble = false } = {}) {
  return new Promise((resolve, reject) => {
    if (scene.textures.exists(key)) return resolve(key);
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = bubble ? bubbleCanvas(img) : null;
      if (canvas) scene.textures.addCanvas(key, canvas);
      else scene.textures.addImage(key, img);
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
      for (const p of dog.photos) await addBlobTexture(scene, p.key, p.blob, { bubble: true });
      usable.push(dog);
    } catch (e) {
      console.warn(`Could not load the photo for ${dog.name}; skipping it`, e);
    }
  }
  scene.registry.set('roster', usable);
  return usable;
}
