// Pure maths for boop effects. No Phaser, so it is unit tested in tests/fx-juice.test.js.
import {
  BURST_BASE,
  BURST_PER_STREAK,
  BURST_REDUCED_MOTION,
  STREAK_CAP,
  PITCH_VARIATION,
  STREAK_PITCH_CENTS,
} from '../config.js';

/** Cents for a pitch ratio of (1 + variation): 0.08 → about 133 cents. */
export const pitchSpreadCents = (variation = PITCH_VARIATION) => 1200 * Math.log2(1 + variation);

const clampLevel = (level, cap) => Math.min(Math.max(Math.floor(level) || 1, 1), cap);

/**
 * Detune in cents for one boop: a random ±spread plus one step per streak level above 1.
 * Level is clamped to 1..cap.
 */
export function detuneCents(
  level,
  { rng = Math.random, variation = PITCH_VARIATION, stepCents = STREAK_PITCH_CENTS, cap = STREAK_CAP } = {},
) {
  const spread = pitchSpreadCents(variation);
  return (rng() * 2 - 1) * spread + (clampLevel(level, cap) - 1) * stepCents;
}

/** Particles in one burst: grows with the streak, smaller under reduced motion. */
export function burstCount(
  level,
  reduced = false,
  { base = BURST_BASE, perStreak = BURST_PER_STREAK, reducedCount = BURST_REDUCED_MOTION, cap = STREAK_CAP } = {},
) {
  if (reduced) return reducedCount;
  return base + (clampLevel(level, cap) - 1) * perStreak;
}

/** A decaying wiggle for the sneeze: t runs 0→1, returns degrees. Starts and ends at 0. */
export function shakeAngle(t, amplitude, cycles) {
  const c = Math.min(Math.max(t, 0), 1);
  return amplitude * Math.sin(c * cycles * 2 * Math.PI) * (1 - c);
}

/** A random tilt in ±maxDeg, never smaller than a third of maxDeg so it always reads. */
export function randomTilt(maxDeg, rng = Math.random) {
  if (!maxDeg) return 0;
  const mag = maxDeg * (1 / 3 + (2 / 3) * rng());
  return rng() < 0.5 ? -mag : mag;
}
