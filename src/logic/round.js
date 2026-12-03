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

export const rollSneeze = (chance, rng = Math.random) => rng() < chance;
