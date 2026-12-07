import { describe, it, expect } from 'vitest';
import { cleanName } from '../src/byod/names.js';

describe('cleanName', () => {
  it('defaults to "Your pet"', () => {
    expect(cleanName('')).toBe('Your pet');
    expect(cleanName('   ')).toBe('Your pet');
    expect(cleanName(undefined)).toBe('Your pet');
  });
  it('keeps markup characters as literal text', () => {
    expect(cleanName('<b>Rex</b>')).toBe('<b>Rex</b>');
  });
  it('caps at 20 characters', () => {
    expect(cleanName('a'.repeat(30))).toBe('a'.repeat(20));
  });
  it('strips C0, DEL and C1 controls', () => {
    expect(cleanName('Re\u0000x\u007f\u0085\u009b')).toBe('Rex');
  });
  it('strips bidi controls that could reorder text', () => {
    expect(cleanName('‮Rex‬')).toBe('Rex');
    expect(cleanName('⁦R⁧e⁨x⁩‎‏؜')).toBe('Rex');
  });
  it('keeps the zero-width joiner, so joined emoji survive', () => {
    expect(cleanName('Rex 🐕‍🦺')).toBe('Rex 🐕‍🦺');
  });
  it('never cuts an emoji in half at the cap', () => {
    const name = 'a'.repeat(19) + '🐕‍🦺';
    const out = cleanName(name);
    expect(out.endsWith('🐕‍🦺') || out === 'a'.repeat(19)).toBe(true);
    expect(out).not.toMatch(/‍$/);
  });
  it('collapses whitespace', () => {
    expect(cleanName('  Sir   Boops\ta lot ')).toBe('Sir Boopsa lot');
  });
});
