import { describe, it, expect } from 'vitest';
import { shouldShowTurnMessage } from '../src/turnMessage.js';

// A phone held upright, by default; each test changes one thing.
const phone = { orientationType: 'portrait-primary', shortSide: 390, coarse: true, typing: false };

describe('turn your phone upright', () => {
  it('shows on a phone held sideways (either way round)', () => {
    expect(shouldShowTurnMessage({ ...phone, orientationType: 'landscape-primary' })).toBe(true);
    expect(shouldShowTurnMessage({ ...phone, orientationType: 'landscape-secondary' })).toBe(true);
  });

  it('never shows on a phone held upright', () => {
    expect(shouldShowTurnMessage(phone)).toBe(false);
  });

  it('never shows while typing, even if the device reports sideways (the iPhone keyboard bug, Dec 6)', () => {
    expect(shouldShowTurnMessage({ ...phone, orientationType: 'landscape-primary', typing: true })).toBe(false);
  });

  it('upright with the keyboard open stays hidden: only the device orientation counts, not the page shape', () => {
    // The page may be short and wide with the keyboard up; that is not an input here at all.
    expect(shouldShowTurnMessage({ ...phone, typing: false })).toBe(false);
  });

  it('falls back to window.orientation on older iPhones', () => {
    const old = { ...phone, orientationType: undefined };
    expect(shouldShowTurnMessage({ ...old, windowOrientation: 90 })).toBe(true);
    expect(shouldShowTurnMessage({ ...old, windowOrientation: -90 })).toBe(true);
    expect(shouldShowTurnMessage({ ...old, windowOrientation: 0 })).toBe(false);
  });

  it('never blocks the game when it cannot tell', () => {
    expect(shouldShowTurnMessage({ ...phone, orientationType: undefined })).toBe(false);
  });

  it('laptops and tablets never see it', () => {
    expect(shouldShowTurnMessage({ ...phone, orientationType: 'landscape-primary', coarse: false })).toBe(false);
    expect(shouldShowTurnMessage({ ...phone, orientationType: 'landscape-primary', shortSide: 820 })).toBe(false);
  });
});
