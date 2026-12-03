// Pure helpers for background removal: turn the segmenter's "dog" confidence mask into
// an alpha channel, measure it, and find the box around the dog. No DOM, no MediaPipe.

/**
 * Confidence (0-1 per pixel) to alpha (0-255), with a soft edge: below `lo` is fully
 * transparent, above `hi` fully opaque, and a smoothstep in between so fur edges fade.
 */
export function alphaFromConfidence(conf, lo = 0.35, hi = 0.65) {
  const out = new Uint8ClampedArray(conf.length);
  const span = hi - lo || 1e-6;
  for (let i = 0; i < conf.length; i++) {
    const t = Math.min(1, Math.max(0, (conf[i] - lo) / span));
    out[i] = Math.round(t * t * (3 - 2 * t) * 255);
  }
  return out;
}

/** Share (0-1) of pixels that are at least half opaque. */
export function coverage(alpha) {
  if (!alpha.length) return 0;
  let n = 0;
  for (let i = 0; i < alpha.length; i++) if (alpha[i] >= 128) n++;
  return n / alpha.length;
}

/**
 * The smallest box (in mask px) holding every pixel with alpha above `threshold`, grown
 * by `pad` (a fraction of the box's longer side) and kept inside the mask.
 * Returns null when nothing is above the threshold.
 */
export function alphaBounds(alpha, w, h, threshold = 16, pad = 0.04) {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      if (alpha[row + x] > threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const p = Math.round(Math.max(maxX - minX + 1, maxY - minY + 1) * pad);
  const x = Math.max(0, minX - p);
  const y = Math.max(0, minY - p);
  return { x, y, w: Math.min(w, maxX + 1 + p) - x, h: Math.min(h, maxY + 1 + p) - y };
}

/** Scale a box from mask px to image px, rounding outwards so nothing is cut off. */
export function scaleBox(box, maskW, maskH, imgW, imgH) {
  const sx = imgW / maskW;
  const sy = imgH / maskH;
  const x = Math.max(0, Math.floor(box.x * sx));
  const y = Math.max(0, Math.floor(box.y * sy));
  return {
    x,
    y,
    w: Math.min(imgW, Math.ceil((box.x + box.w) * sx)) - x,
    h: Math.min(imgH, Math.ceil((box.y + box.h) * sy)) - y,
  };
}

/** RGBA pixels for a mask canvas: black, with the alpha channel set from `alpha`. */
export function alphaToRgba(alpha) {
  const rgba = new Uint8ClampedArray(alpha.length * 4);
  for (let i = 0; i < alpha.length; i++) rgba[i * 4 + 3] = alpha[i];
  return rgba;
}
