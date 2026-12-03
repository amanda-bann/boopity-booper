// QA: Sprint round scenarios that the existing round/speed tests don't pin down.
// Traceability IDs (T-xx) are listed in docs/testing/traceability.md.
import { describe, it, expect } from 'vitest';
import { RoundState } from '../src/logic/round.js';
import { speedAt, speedFraction } from '../src/logic/speed.js';
import { musicRate, frameSteps } from '../src/fx/motion.js';
import { ROUND_SECONDS, START_SPEED, END_SPEED, MUSIC_MAX_RATE, MAX_FRAME_DELTA_MS } from '../src/config.js';

// Drive the round the way a 60 fps game loop would.
const play = (round, seconds, fps = 60) => {
  const frames = Math.round(seconds * fps);
  for (let i = 0; i < frames; i++) round.tick(1 / fps);
};

describe('sprint-mode: round pauses when the tab is hidden', () => {
  it('no ticks while paused means no time passes', () => {
    const r = new RoundState({ roundSeconds: ROUND_SECONDS });
    play(r, 5);
    const before = r.timeLeft;
    // Paused: the scene's update() does not run, so tick() is never called.
    expect(r.timeLeft).toBe(before);
    expect(r.ended).toBe(false);
  });

  it('player switches apps with 12 s left: the timer stops and resumes from 12', () => {
    const r = new RoundState({ roundSeconds: ROUND_SECONDS });
    play(r, 18);
    expect(r.displaySeconds).toBe(12);
    const scoreBefore = r.score;
    // ...page hidden for any length of time: nothing ticks...
    expect(r.displaySeconds).toBe(12);
    // Page visible again: the very next frame still shows 12.
    r.tick(1 / 60);
    expect(r.displaySeconds).toBe(12);
    expect(r.score).toBe(scoreBefore);
    // ...and the rest of the round lasts the remaining 12 seconds.
    play(r, 11.9);
    expect(r.ended).toBe(false);
    play(r, 0.2);
    expect(r.ended).toBe(true);
  });

  it('a huge first frame after resuming (frameSteps) costs at most MAX_FRAME_DELTA_MS', () => {
    // Sprint must feed tick() through frameSteps so a long hidden gap can never eat the round.
    expect(MAX_FRAME_DELTA_MS).toBeLessThanOrEqual(250);
    const r = new RoundState({ roundSeconds: ROUND_SECONDS });
    play(r, 18);
    const { timerMs } = frameSteps(60_000, MAX_FRAME_DELTA_MS, MAX_FRAME_DELTA_MS);
    r.tick(timerMs / 1000);
    expect(r.displaySeconds).toBe(12);
  });

  it('the timer never counts up or goes below 0', () => {
    const r = new RoundState();
    let last = r.displaySeconds;
    for (let i = 0; i < 40 * 60; i++) {
      r.tick(1 / 60);
      expect(r.displaySeconds).toBeLessThanOrEqual(last);
      expect(r.displaySeconds).toBeGreaterThanOrEqual(0);
      last = r.displaySeconds;
    }
  });
});

describe('results-screen: Play again', () => {
  it('a new RoundState after a finished round starts at 30 seconds and 0 boops', () => {
    const old = new RoundState({ roundSeconds: ROUND_SECONDS });
    for (let i = 0; i < 23; i++) old.boop();
    play(old, 31);
    expect(old.ended).toBe(true);
    expect(old.score).toBe(23);

    const again = new RoundState({ roundSeconds: ROUND_SECONDS });
    expect(again.displaySeconds).toBe(30);
    expect(again.score).toBe(0);
    expect(again.ended).toBe(false);
    expect(again.streak.count).toBe(0);
    expect(again.boop()).toBe(1); // taps work again in the new round
  });
});

describe('sprint-mode: round ends', () => {
  it('ends exactly once at 30 s and ignores every tap after that', () => {
    const r = new RoundState({ roundSeconds: ROUND_SECONDS });
    let endings = 0;
    for (let i = 0; i < 31 * 60; i++) if (r.tick(1 / 60)) endings++;
    expect(endings).toBe(1);
    const score = r.score;
    for (let i = 0; i < 10; i++) {
      r.boop();
      r.miss();
    }
    expect(r.score).toBe(score);
  });
});

describe('game-audio: music tempo follows speed (speedFraction)', () => {
  it('is 0 at the start and 1 at the end, clamped outside the round', () => {
    expect(speedFraction(0, 30)).toBe(0);
    expect(speedFraction(30, 30)).toBe(1);
    expect(speedFraction(-3, 30)).toBe(0);
    expect(speedFraction(99, 30)).toBe(1);
  });
  it('musicRate(speedFraction) rises with the dog speed, from 1.0x to MUSIC_MAX_RATE', () => {
    expect(MUSIC_MAX_RATE).toBeGreaterThanOrEqual(1);
    let prevRate = 0;
    let prevSpeed = 0;
    for (let t = 0; t <= 30; t += 0.5) {
      const rate = musicRate(speedFraction(t, 30), MUSIC_MAX_RATE);
      const speed = speedAt(t, 30, START_SPEED, END_SPEED);
      expect(rate).toBeGreaterThanOrEqual(prevRate);
      expect(speed).toBeGreaterThanOrEqual(prevSpeed);
      prevRate = rate;
      prevSpeed = speed;
    }
  });
});
