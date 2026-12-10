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
