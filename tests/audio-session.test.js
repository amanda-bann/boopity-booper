import { describe, it, expect } from 'vitest';
import { useMediaAudioSession } from '../src/audioSession.js';

describe('useMediaAudioSession (iPhone silent switch)', () => {
  it("asks for a 'playback' session where Safari offers one", () => {
    const nav = { audioSession: { type: 'auto' } };
    expect(useMediaAudioSession(nav)).toBe(true);
    expect(nav.audioSession.type).toBe('playback');
  });
  it('does nothing in browsers without audioSession', () => {
    expect(useMediaAudioSession({})).toBe(false);
    expect(useMediaAudioSession(undefined)).toBe(false);
  });
  it('never throws if the browser refuses', () => {
    const nav = { audioSession: { get type() { return 'auto'; }, set type(_) { throw new Error('nope'); } } };
    expect(useMediaAudioSession(nav)).toBe(false);
  });
});
