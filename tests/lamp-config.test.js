import { devPick } from '../src/config.js';
// Lamp's dev URL switches in src/config.js, read once at import: each case stubs location and
// imports a fresh copy of the module.
import { describe, it, expect, vi, afterEach } from 'vitest';

async function configWith(search) {
  vi.resetModules();
  if (search !== null) vi.stubGlobal('location', { search });
  return import('../src/config.js');
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('Lamp config', () => {
  it("the dog's pink cast and the other picks keep their defaults when the address has no switch", async () => {
    for (const search of ['', '?lamp=1']) {
      const c = await configWith(search);
      expect(c.LAMP_DOG_TINT).toBe(0.3); // Amanda's pick: strong
      expect(c.LAMP_GLOW_LEVEL).toBe(3);
      expect(c.LAMP_BUBBLE_COVER).toBe(0.92);
      expect(c.LAMP_BUBBLE_FIT).toBe('shape');
    }
    expect((await configWith('?lamp=1&lamptint=0')).LAMP_DOG_TINT).toBe(0);
  });

  it('LAMP_WARM_START is on by default; dev ?lampwarm=0 turns it off', async () => {
    expect((await configWith(null)).LAMP_WARM_START).toBe(true);
    expect((await configWith('')).LAMP_WARM_START).toBe(true);
    expect((await configWith('?lamp=1')).LAMP_WARM_START).toBe(true);
    expect((await configWith('?lamp=1&lampwarm=0')).LAMP_WARM_START).toBe(false);
  });

  it('the Lamp background is in SCREEN_BGS only when Lamp is on (so Boot skips bg-moon.jpg otherwise)', async () => {
    const off = await configWith(null);
    expect(off.LAMP_ENABLED).toBe(false);
    expect(off.SCREEN_BGS).not.toHaveProperty('lamp');
    expect(Object.values(off.SCREEN_BGS)).not.toContain('moon');
    const on = await configWith('?lamp=1');
    expect(on.LAMP_ENABLED).toBe(true);
    expect(on.SCREEN_BGS.lamp).toBe('moon');
  });

  it('Boot paints the Lamp screen with ?lampbg=<name> when Lamp is on', async () => {
    await configWith('?lamp=1&lampbg=lamp-room');
    const { SCREEN_BGS } = await import('../src/config.js');
    const { paintingFor } = await import('../src/art/background.js');
    const names = new Set(Object.keys(SCREEN_BGS).map(paintingFor).filter(Boolean)); // as Boot does
    expect(paintingFor('lamp')).toBe('lamp-room');
    expect(names.has('lamp-room')).toBe(true);
    expect(names.has('moon')).toBe(false);
  });
});

// Amanda, Dec 9: the dog's pink cast vanished. With no ?lamptint in the address, Number(null) is 0,
// which picked "none" instead of the default. devPick only uses a dev switch that is really there.
describe('devPick', () => {
  const table = [0, 0.12, 0.2, 0.3];
  it('no switch in the address → the default', () => {
    expect(devPick(new URLSearchParams(''), 'lamptint', table, 0.3)).toBe(0.3);
    expect(devPick(null, 'lamptint', table, 0.3)).toBe(0.3);
  });
  it('a switch that is there → its value, 0 included', () => {
    expect(devPick(new URLSearchParams('lamptint=0'), 'lamptint', table, 0.3)).toBe(0);
    expect(devPick(new URLSearchParams('lamptint=2'), 'lamptint', table, 0.3)).toBe(0.2);
  });
  it('an unknown value → the default', () => {
    expect(devPick(new URLSearchParams('lamptint=9'), 'lamptint', table, 0.3)).toBe(0.3);
    expect(devPick(new URLSearchParams('lamptint='), 'lamptint', table, 0.3)).toBe(0.3);
  });
});
