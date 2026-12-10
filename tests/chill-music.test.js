// Chill music on a second visit (Amanda, Dec 9): once the music was downloaded, later Chill visits
// were silent. Chill asked Phaser "is this scene active?" while still in create(), where Phaser
// says no (a scene only counts as running after create), so the cached music was skipped.
import { describe, it, expect, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Scene: class {
      constructor(key) {
        this.sys = { settings: { key } };
      }
    },
  },
}));

import { Chill } from '../src/scenes/Chill.js';

function fakeChill({ cached = true, active = false } = {}) {
  const c = new Chill();
  const music = { play: vi.fn(), pause: vi.fn(), resume: vi.fn(), stop: vi.fn(), destroy: vi.fn(), isPlaying: true };
  const listeners = {};
  c.sys = { settings: { key: 'Chill' }, isActive: () => active }; // false while create() runs
  c.cache = { audio: { exists: () => cached } };
  c.sound = { add: vi.fn(() => music), context: { state: 'running' } };
  c.load = {
    state: 0, list: { size: 0 },
    setPath: vi.fn(), audio: vi.fn(), start: vi.fn(), off: vi.fn(),
    once: vi.fn((ev, fn) => { listeners[ev] = fn; }),
  };
  c.leaving = false;
  c.pausedByHide = false;
  return { c, music, listeners };
}

describe('Chill music', () => {
  it('plays music that is already downloaded, even during create()', () => {
    const { c, music } = fakeChill({ cached: true, active: false });
    c.startMusic();
    expect(music.play).toHaveBeenCalled();
    expect(c.music).toBe(music);
  });

  it('plays the music once the first download finishes', () => {
    const { c, music, listeners } = fakeChill({ cached: false, active: true });
    c.startMusic();
    expect(music.play).not.toHaveBeenCalled();
    c.cache.audio.exists = () => true;
    listeners.complete();
    expect(music.play).toHaveBeenCalled();
  });

  it('does not start if the player has already left Chill', () => {
    const { c, music, listeners } = fakeChill({ cached: false });
    c.startMusic();
    c.leaving = true;
    c.cache.audio.exists = () => true;
    listeners.complete();
    expect(music.play).not.toHaveBeenCalled();
  });

  it('waits while the page is hidden (resume() starts it later)', () => {
    const { c, music, listeners } = fakeChill({ cached: false });
    c.startMusic();
    c.pausedByHide = true;
    c.cache.audio.exists = () => true;
    listeners.complete();
    expect(music.play).not.toHaveBeenCalled();
  });
});

describe('Chill music after the scene closed', () => {
  it('does not start a download that finishes after Chill shut down', () => {
    const { c, music, listeners } = fakeChill({ cached: false });
    c.startMusic();
    c.closed = true;
    c.cache.audio.exists = () => true;
    listeners.complete();
    expect(music.play).not.toHaveBeenCalled();
  });
});
