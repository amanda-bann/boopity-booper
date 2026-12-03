import { PHOTO_MAX_PX, PHOTO_QUALITY, PHOTO_MAX_FILE_BYTES } from '../config.js';
import { toPixelRect } from './crop.js';

export class PhotoError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = 'PhotoError';
    this.cause = cause;
  }
}

export const FRIENDLY_PHOTO_ERROR = "That photo didn't work — try another";

/** Scale (w, h) down so the long side is at most maxPx. Never scales up. */
export function fitWithin(w, h, maxPx = PHOTO_MAX_PX) {
  const scale = Math.min(1, maxPx / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

const defaultDeps = () => ({
  decode: (file) => createImageBitmap(file, { imageOrientation: 'from-image' }),
  makeCanvas: (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  },
  toBlob: (canvas, type, quality) => new Promise((res) => canvas.toBlob(res, type, quality)),
});

/**
 * Decode a picked photo the right way up, resize it to at most 720 px on the long side,
 * and re-encode it from pixels. Re-encoding drops every bit of EXIF (including GPS).
 * Only the new blob is returned; the original File is never kept.
 */
export async function processPhoto(file, deps = defaultDeps()) {
  if (!file || (file.type && !file.type.startsWith('image/'))) {
    throw new PhotoError(FRIENDLY_PHOTO_ERROR);
  }
  // A huge file can run a phone out of memory while decoding: refuse it up front.
  if (typeof file.size === 'number' && file.size > PHOTO_MAX_FILE_BYTES) {
    throw new PhotoError(FRIENDLY_PHOTO_ERROR);
  }
  let bitmap;
  try {
    bitmap = await deps.decode(file);
  } catch (e) {
    throw new PhotoError(FRIENDLY_PHOTO_ERROR, e);
  }
  try {
    if (!bitmap?.width || !bitmap?.height) throw new PhotoError(FRIENDLY_PHOTO_ERROR);
    const { width, height } = fitWithin(bitmap.width, bitmap.height);
    const canvas = deps.makeCanvas(width, height);
    try {
      canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
      const blob = await encodeCanvas(canvas, deps);
      return { blob, width, height };
    } finally {
      releaseCanvas(canvas);
    }
  } catch (e) {
    throw e instanceof PhotoError ? e : new PhotoError(FRIENDLY_PHOTO_ERROR, e);
  } finally {
    bitmap?.close?.();
  }
}

/**
 * Encode a canvas as WebP. Browsers that cannot encode WebP silently return PNG, so the
 * type is checked: photos fall back to JPEG, and cut-outs (alpha: true) fall back to PNG
 * so their transparency survives. Throws PhotoError when nothing can be encoded.
 */
export async function encodeCanvas(canvas, deps = defaultDeps(), { alpha = false } = {}) {
  let blob = await deps.toBlob(canvas, 'image/webp', PHOTO_QUALITY);
  if (!blob || blob.type !== 'image/webp') {
    blob = alpha ? await deps.toBlob(canvas, 'image/png') : await deps.toBlob(canvas, 'image/jpeg', 0.85);
  }
  if (!blob) throw new PhotoError(FRIENDLY_PHOTO_ERROR);
  return blob;
}

/**
 * Crop an already-processed photo. `source` is anything drawImage accepts (the
 * HTMLImageElement behind a Phaser texture), `srcW` x `srcH` its size, and `rect` the crop
 * frame in its pixels. The result is re-encoded from pixels, at most 720 px on the long side.
 */
export async function cropPhoto(source, srcW, srcH, rect, deps = defaultDeps()) {
  try {
    const r = toPixelRect(rect, srcW, srcH);
    const { width, height } = fitWithin(r.w, r.h);
    const canvas = deps.makeCanvas(width, height);
    try {
      canvas.getContext('2d').drawImage(source, r.x, r.y, r.w, r.h, 0, 0, width, height);
      const blob = await encodeCanvas(canvas, deps);
      return { blob, width, height };
    } finally {
      releaseCanvas(canvas);
    }
  } catch (e) {
    throw e instanceof PhotoError ? e : new PhotoError(FRIENDLY_PHOTO_ERROR, e);
  }
}

/** Free a canvas's pixel memory now (phones keep it until GC otherwise). */
export function releaseCanvas(canvas) {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}
