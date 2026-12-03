/** Linear speed ramp from start to end over the round. Clamped, so it never drops. */
export function speedAt(elapsedSec, roundSec, start, end) {
  const t = Math.min(Math.max(elapsedSec / roundSec, 0), 1);
  return start + (end - start) * t;
}

/** Fraction of the way from start to end speed (0-1), used for the music rate. */
export function speedFraction(elapsedSec, roundSec) {
  return Math.min(Math.max(elapsedSec / roundSec, 0), 1);
}
