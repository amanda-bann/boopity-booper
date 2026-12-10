import { describe, it, expect, vi } from 'vitest';
import { wakeAudioOnTap, WAKE_EVENTS } from '../src/audioWake.js';

// A fake window: records listeners so a test can "tap".
function fakeTarget() {
  const listeners = {};
  return {
    listeners,
    addEventListener: (type, fn) => ((listeners[type] ??= []).push(fn)),
    removeEventListener: (type, fn) => (listeners[type] = (listeners[type] ?? []).filter((f) => f !== fn)),
    tap(type = 'touchend') {
      for (const fn of listeners[type] ?? []) fn();
    },
  };
}
const fakeGame = (state) => {
  const context = { state, resume: vi.fn(() => Promise.resolve()) };
  return { context, game: { sound: { context } } };
};

describe('wakeAudioOnTap (iPhone: sound off after switching apps, Dec 10)', () => {
  it('turns the sound back on with the next tap when it is suspended', () => {
    const target = fakeTarget();
    const { game, context } = fakeGame('suspended');
    wakeAudioOnTap(game, target);
    target.tap('touchend');
    expect(context.resume).toHaveBeenCalledTimes(1);
  });

  it("also wakes an 'interrupted' context (iOS)", () => {
    const target = fakeTarget();
    const { game, context } = fakeGame('interrupted');
    wakeAudioOnTap(game, target);
    target.tap('pointerup');
    expect(context.resume).toHaveBeenCalledTimes(1);
  });

  it('leaves running or closed sound alone', () => {
    const target = fakeTarget();
    const { game, context } = fakeGame('running');
    wakeAudioOnTap(game, target);
    target.tap();
    context.state = 'closed';
    target.tap();
    expect(context.resume).not.toHaveBeenCalled();
  });

  it('keeps working after the first wake (every return from another app)', () => {
    const target = fakeTarget();
    const { game, context } = fakeGame('suspended');
    wakeAudioOnTap(game, target);
    target.tap();
    context.state = 'running';
    target.tap();
    context.state = 'suspended'; // switched apps again
    target.tap();
    expect(context.resume).toHaveBeenCalledTimes(2);
  });

  it('listens to every kind of tap or key iOS accepts as a user gesture', () => {
    const target = fakeTarget();
    wakeAudioOnTap(fakeGame('running').game, target);
    for (const type of WAKE_EVENTS) expect(target.listeners[type]?.length).toBe(1);
    expect(WAKE_EVENTS).toEqual(expect.arrayContaining(['touchend', 'pointerup', 'mouseup', 'keydown']));
  });

  it('never throws: no sound manager (HTML5 audio or no audio), or resume refused', async () => {
    const target = fakeTarget();
    wakeAudioOnTap({ sound: {} }, target);
    expect(() => target.tap()).not.toThrow();
    const t2 = fakeTarget();
    const { game, context } = fakeGame('suspended');
    context.resume = vi.fn(() => Promise.reject(new Error('not allowed')));
    wakeAudioOnTap(game, t2);
    expect(() => t2.tap()).not.toThrow();
    await Promise.resolve();
  });
});
