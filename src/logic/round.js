// Round state: score, timer and streak. No Phaser, so it can be unit tested.

export class Streak {
  constructor(cap = 5) {
    this.cap = cap;
    this.count = 0;
  }
  /** Register a boop. Returns the effect level 1..cap. */
  hit() {
    this.count += 1;
    return this.level;
  }
  get level() {
    return Math.min(Math.max(this.count, 1), this.cap);
  }
  reset() {
    this.count = 0;
  }
}

export class RoundState {
  constructor({ roundSeconds = 30, streakCap = 5 } = {}) {
    this.roundSeconds = roundSeconds;
    this.streak = new Streak(streakCap);
    this.score = 0;
    this.elapsed = 0;
    this.ended = false;
  }
  get timeLeft() {
    return Math.max(this.roundSeconds - this.elapsed, 0);
  }
  /** Whole seconds shown on the HUD (30 at the start, 0 at the end). */
  get displaySeconds() {
    return Math.max(0, Math.ceil(this.timeLeft - 1e-9));
  }
  /** Advance the clock. Returns true on the tick the round ends. */
  tick(dtSec) {
    if (this.ended) return false;
    this.elapsed = Math.min(this.elapsed + dtSec, this.roundSeconds);
    if (this.elapsed >= this.roundSeconds) {
      this.ended = true;
      return true;
    }
    return false;
  }
  /** A boop: +1 score, streak up. Returns the streak level, or null if the round is over. */
  boop() {
    if (this.ended) return null;
    this.score += 1;
    return this.streak.hit();
  }
  /** A miss: no score change, streak reset. */
  miss() {
    if (this.ended) return false;
    this.streak.reset();
    return true;
  }
}

/**
 * When the dog sneezes: after a random min..max boops, then again after another min..max.
 * A plain 1-in-N roll per boop is streaky (early sneezes, back-to-back sneezes), which
 * felt like far too many in play (Amanda, Dec 4). Spacing keeps the average and drops the
 * streaks. boop() is called once per boop and returns true when this boop sneezes.
 */
export function sneezeSpacing({ min, max, rng = Math.random }) {
  const draw = () => min + Math.floor(rng() * (max - min + 1));
  let left = draw();
  return {
    boop() {
      left -= 1;
      if (left > 0) return false;
      left = draw();
      return true;
    },
  };
}
