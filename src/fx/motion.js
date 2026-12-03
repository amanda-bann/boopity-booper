// Pure movement maths for the Sprint dog. No Phaser, so it is unit tested in tests/sprint-motion.test.js.

const DEG = Math.PI / 180;

/** Scale that fits a w×h image inside maxW×maxH (keeps aspect ratio). */
export function fitScale(w, h, maxW, maxH) {
  if (!(w > 0) || !(h > 0)) return 1;
  return Math.min(maxW / w, maxH / h);
}

/**
 * Half extents of the dog's worst-case on-screen box: the fitted size grown by the
 * squash and rotated by the largest tilt, so the dog stays fully visible while juiced.
 */
export function worstCaseHalfExtents(dispW, dispH, { squash = 0, maxTiltDeg = 0 } = {}) {
  const a = Math.abs(maxTiltDeg) * DEG;
  const grow = 1 + squash;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return {
    hw: ((dispW * c + dispH * s) * grow) / 2,
    hh: ((dispW * s + dispH * c) * grow) / 2,
  };
}

/**
 * Where the dog's centre may go: the area below the HUD, inset on every side,
 * shrunk by the dog's half extents. Collapses to the middle if the dog is too big.
 */
export function playBounds({ width, height, top, inset, hw, hh }) {
  let minX = inset + hw;
  let maxX = width - inset - hw;
  let minY = top + inset + hh;
  let maxY = height - inset - hh;
  if (minX > maxX) minX = maxX = width / 2;
  if (minY > maxY) minY = maxY = (top + height) / 2;
  return { minX, maxX, minY, maxY };
}

/** Clamp a point into bounds. */
export function clampToBounds(x, y, b) {
  return { x: Math.min(Math.max(x, b.minX), b.maxX), y: Math.min(Math.max(y, b.minY), b.maxY) };
}

function reflectAxis(p, d, min, max) {
  if (min === max) return { p: min, d };
  const span = max - min;
  // Fold the overshoot back in (handles any overshoot, even several spans).
  let q = (p - min) % (2 * span);
  if (q < 0) q += 2 * span;
  const flips = Math.floor((p - min) / span);
  const np = q <= span ? min + q : max - (q - span);
  return { p: np, d: flips % 2 !== 0 ? -d : d };
}

/**
 * Move a point along a unit direction by `dist` and bounce off the bounds.
 * Returns { x, y, dx, dy }; the result is always inside the bounds.
 */
export function stepBounce(x, y, dx, dy, dist, b) {
  const rx = reflectAxis(x + dx * dist, dx, b.minX, b.maxX);
  const ry = reflectAxis(y + dy * dist, dy, b.minY, b.maxY);
  return { x: rx.p, y: ry.p, dx: rx.d, dy: ry.d };
}

/**
 * Keep a direction at least `minDeg` away from both axes, so the dog never slides
 * flat along one wall. Keeps the quadrant.
 */
export function avoidAxes(dx, dy, minDeg) {
  const m = Math.min(Math.max(minDeg, 0), 45) * DEG;
  let a = Math.atan2(Math.abs(dy), Math.abs(dx)); // 0..90° within the quadrant
  a = Math.min(Math.max(a, m), Math.PI / 2 - m);
  return { dx: Math.cos(a) * (dx < 0 ? -1 : 1), dy: Math.sin(a) * (dy < 0 ? -1 : 1) };
}

/** A random unit direction that is not near an axis. */
export function randomDirection(minDeg, rng = Math.random) {
  const a = rng() * 2 * Math.PI;
  return avoidAxes(Math.cos(a), Math.sin(a), minDeg);
}

/** Turn a direction by a random angle in ±maxDeg, then keep it off the axes. */
export function nudgeDirection(dx, dy, maxDeg, minDeg = 0, rng = Math.random) {
  const t = (rng() * 2 - 1) * maxDeg * DEG;
  const c = Math.cos(t);
  const s = Math.sin(t);
  return avoidAxes(dx * c - dy * s, dx * s + dy * c, minDeg);
}

/** Music playback rate: 1.0 at the start of the round up to maxRate at the end. */
export const musicRate = (fraction, maxRate) => 1 + (maxRate - 1) * Math.min(Math.max(fraction, 0), 1);

/**
 * Centre for a sprite (origin 0.5, at rest: no rotation) so that its nose lands on (nx, ny).
 * Used by the photo swap so the new photo's nose appears where the old one was drawn.
 */
export function placeForNose(nx, ny, nose, texW, texH, scale) {
  return { x: nx - (nose.x - 0.5) * texW * scale, y: ny - (nose.y - 0.5) * texH * scale };
}

/** Split a raw frame delta into the timer step and the movement step (both in ms). */
export function frameSteps(deltaMs, maxFrameMs, maxMoveMs) {
  const d = Math.max(0, Number.isFinite(deltaMs) ? deltaMs : 0);
  const timer = Math.min(d, maxFrameMs);
  return { timerMs: timer, moveMs: Math.min(timer, maxMoveMs) };
}
