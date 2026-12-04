// Regression: the Results tap guard must block taps for 500 ms after the screen appears.
// A scene's clock (`this.time.now`) is only synced when the game boots and while the scene
// runs, so inside create() it is stale (boot time, or when Results last ran). The guard
// must measure from the game loop's current time instead.
import { describe, it, expect, vi } from 'vitest';

vi.mock('phaser', () => ({ default: { Scene: class { constructor(key) { this.sys = { settings: { key } }; } } } }));

const buttons = {};
vi.mock('../src/ui.js', () => ({
  addBackground: () => {},
  textStyle: () => ({}),
  addButton: (_scene, _x, _y, label, onTap) => {
    buttons[label] = onTap;
    return { container: { setAlpha() {} } };
  },
}));

import { Results } from '../src/scenes/Results.js';
import { RESULTS_TAP_GUARD_MS } from '../src/config.js';

function makeResults({ staleClock, loopTime }) {
  const r = new Results();
  // Stand-in for Phaser Text and Graphics: any method chains, sizes are plain numbers.
  const chain = new Proxy(
    { x: 0, y: 0, width: 100, height: 40, originX: 0.5, originY: 0.5 },
    { get: (t, k) => (k in t ? t[k] : () => chain) },
  );
  r.game = { loop: { time: loopTime } };
  r.time = { now: staleClock };
  r.add = { text: () => chain, graphics: () => chain };
  r.tweens = { add: () => {} };
  r.cache = { audio: { exists: (k) => k === 'huff' } };
  r.sound = { play: vi.fn() };
  r.scene = { start: vi.fn(), bringToTop: () => {} };
  return r;
}

describe('Results tap guard', () => {
  it.each([
    ['first visit (clock still at boot time)', 0],
    ['return visit (clock stuck at the last visit)', 20_000],
  ])('blocks a tap 100 ms after the screen appears: %s', (_name, staleClock) => {
    const r = makeResults({ staleClock, loopTime: 50_000 });
    r.create({ score: 3, dogName: 'Tek', selection: 'random' });

    // A late tap from the round, 100 ms in. A few frames have run, so the scene clock
    // has caught up with the loop; only the value captured in create() was stale.
    r.game.loop.time = 50_100;
    r.time.now = 50_100;
    buttons['Play again']();
    buttons['Home']();
    expect(r.scene.start).not.toHaveBeenCalled();

    r.game.loop.time = 50_000 + RESULTS_TAP_GUARD_MS;
    r.time.now = r.game.loop.time; // the clock has caught up after a few frames
    buttons['Play again']();
    expect(r.scene.start).toHaveBeenCalledWith('Sprint', { selection: 'random' });
  });

  it('plays the huff once when the screen appears, and nothing more on taps', () => {
    const r = makeResults({ staleClock: 0, loopTime: 50_000 });
    r.create({ score: 3, dogName: 'Tek', selection: 'random' });
    expect(r.sound.play).toHaveBeenCalledTimes(1);
    expect(r.sound.play).toHaveBeenCalledWith('huff');
    buttons['Play again']();
    expect(r.sound.play).toHaveBeenCalledTimes(1);
  });
});
