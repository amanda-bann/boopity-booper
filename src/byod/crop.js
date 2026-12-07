// Crop-frame maths. Pure functions, no DOM, no Phaser.
// A rect is { x, y, w, h } in photo pixels (the processed photo, at most 720 px on the long side).
import { CROP_MIN_PX, CROP_START_COVER } from '../config.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** The smallest crop side allowed for this photo (never more than the photo itself). */
export function minSide(imgW, imgH, minPx = CROP_MIN_PX) {
  return Math.max(1, Math.min(minPx, imgW, imgH));
}

/** The starting frame: centred and covering most of the photo. */
export function initialCrop(imgW, imgH, cover = CROP_START_COVER) {
  const w = imgW * cover;
  const h = imgH * cover;
  return { x: (imgW - w) / 2, y: (imgH - h) / 2, w, h };
}

/** The starting square frame for the round crop: centred, covering most of the short side. */
export function initialSquare(imgW, imgH, cover = CROP_START_COVER) {
  const s = Math.min(imgW, imgH) * cover;
  return { x: (imgW - s) / 2, y: (imgH - s) / 2, w: s, h: s };
}

/**
 * Drag one corner of a square frame to (px, py) while the opposite corner stays put. The
 * side follows the farther of the two directions, and is held inside the photo and at least
 * the minimum size. (The frame is square because the pet becomes a round bubble.)
 */
export function resizeSquareFromCorner(rect, corner, px, py, imgW, imgH, minPx = CROP_MIN_PX) {
  const m = minSide(imgW, imgH, minPx);
  const left = corner === 'tl' || corner === 'bl';
  const top = corner === 'tl' || corner === 'tr';
  const fixedX = left ? rect.x + rect.w : rect.x;
  const fixedY = top ? rect.y + rect.h : rect.y;
  const room = Math.min(left ? fixedX : imgW - fixedX, top ? fixedY : imgH - fixedY);
  const want = Math.max(left ? fixedX - px : px - fixedX, top ? fixedY - py : py - fixedY);
  const side = clamp(want, Math.min(m, room), room);
  return { x: left ? fixedX - side : fixedX, y: top ? fixedY - side : fixedY, w: side, h: side };
}

/**
 * Keep a rect inside the photo and at least the minimum size. Width and height are
 * independent (the frame has no fixed aspect ratio). A rect that is too big shrinks to
 * the photo; one that pokes out is pushed back in rather than squashed.
 */
export function clampRect(rect, imgW, imgH, minPx = CROP_MIN_PX) {
  const m = minSide(imgW, imgH, minPx);
  const w = clamp(Number.isFinite(rect.w) ? rect.w : imgW, m, imgW);
  const h = clamp(Number.isFinite(rect.h) ? rect.h : imgH, m, imgH);
  const x = clamp(Number.isFinite(rect.x) ? rect.x : 0, 0, imgW - w);
  const y = clamp(Number.isFinite(rect.y) ? rect.y : 0, 0, imgH - h);
  return { x, y, w, h };
}

/** Drag the whole frame by (dx, dy) photo px. Its size never changes. */
export function moveRect(rect, dx, dy, imgW, imgH) {
  return {
    x: clamp(rect.x + dx, 0, imgW - rect.w),
    y: clamp(rect.y + dy, 0, imgH - rect.h),
    w: rect.w,
    h: rect.h,
  };
}

export const CORNERS = ['tl', 'tr', 'bl', 'br'];

/**
 * Drag one corner to (px, py) while the opposite corner stays put. The corner is held
 * inside the photo and cannot cross the opposite corner (minimum size).
 */
export function resizeFromCorner(rect, corner, px, py, imgW, imgH, minPx = CROP_MIN_PX) {
  const m = minSide(imgW, imgH, minPx);
  const left = corner === 'tl' || corner === 'bl';
  const top = corner === 'tl' || corner === 'tr';
  const fixedX = left ? rect.x + rect.w : rect.x;
  const fixedY = top ? rect.y + rect.h : rect.y;
  const nx = left ? clamp(px, 0, fixedX - m) : clamp(px, fixedX + m, imgW);
  const ny = top ? clamp(py, 0, fixedY - m) : clamp(py, fixedY + m, imgH);
  return clampRect(
    { x: Math.min(nx, fixedX), y: Math.min(ny, fixedY), w: Math.abs(fixedX - nx), h: Math.abs(fixedY - ny) },
    imgW,
    imgH,
    minPx,
  );
}

/**
 * Two-finger pinch. `start` is the frame when the second finger went down. The frame is
 * scaled about its centre by curDist / startDist (keeping its aspect ratio), and moved by
 * how far the midpoint between the fingers has travelled. All points are in photo px.
 */
export function pinchRect(start, startDist, curDist, startMid, curMid, imgW, imgH, minPx = CROP_MIN_PX) {
  const m = minSide(imgW, imgH, minPx);
  let s = startDist > 0 && curDist > 0 ? curDist / startDist : 1;
  // Keep the aspect ratio: limit the scale so neither side drops below the minimum or
  // grows past the photo.
  const sMin = Math.max(m / start.w, m / start.h);
  const sMax = Math.min(imgW / start.w, imgH / start.h);
  s = clamp(s, Math.min(sMin, sMax), Math.max(sMin, sMax));
  const w = start.w * s;
  const h = start.h * s;
  const cx = start.x + start.w / 2 + (curMid.x - startMid.x);
  const cy = start.y + start.h / 2 + (curMid.y - startMid.y);
  return clampRect({ x: cx - w / 2, y: cy - h / 2, w, h }, imgW, imgH, minPx);
}

/** Zoom the frame about its centre (desktop mouse wheel). factor > 1 grows it. */
export function zoomRect(rect, factor, imgW, imgH, minPx = CROP_MIN_PX) {
  const c = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
  return pinchRect(rect, 1, factor, c, c, imgW, imgH, minPx);
}

/** Whole-pixel source rect for drawImage, always inside the photo and at least 1 px. */
export function toPixelRect(rect, imgW, imgH) {
  const x = clamp(Math.round(rect.x), 0, imgW - 1);
  const y = clamp(Math.round(rect.y), 0, imgH - 1);
  const w = clamp(Math.round(rect.x + rect.w) - x, 1, imgW - x);
  const h = clamp(Math.round(rect.y + rect.h) - y, 1, imgH - y);
  return { x, y, w, h };
}

/** Which corner handle (if any) is within `reach` photo px of (px, py). Nearest wins. */
export function hitCorner(rect, px, py, reach) {
  let best = null;
  let bestD = reach * reach;
  for (const c of CORNERS) {
    const cx = c === 'tl' || c === 'bl' ? rect.x : rect.x + rect.w;
    const cy = c === 'tl' || c === 'tr' ? rect.y : rect.y + rect.h;
    const d = (px - cx) ** 2 + (py - cy) ** 2;
    if (d <= bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

export const insideRect = (rect, px, py) =>
  px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;

// --- Nose positions across a crop or trim -----------------------------------------------
// nose is { x, y, r } as fractions; x and y of the image size, r of the image width.

const unit = (v) => clamp(v, 0, 1);

/** A nose marked on a (fromW x fromH) image, re-expressed in the sub-image `rect` of it. */
export function noseIntoRect(nose, fromW, fromH, rect) {
  return {
    x: unit((nose.x * fromW - rect.x) / rect.w),
    y: unit((nose.y * fromH - rect.y) / rect.h),
    r: unit((nose.r * fromW) / rect.w),
  };
}

/** The inverse of noseIntoRect: back from the sub-image to the full image. */
export function noseOutOfRect(nose, fromW, fromH, rect) {
  return {
    x: unit((nose.x * rect.w + rect.x) / fromW),
    y: unit((nose.y * rect.h + rect.y) / fromH),
    r: unit((nose.r * rect.w) / fromW),
  };
}
