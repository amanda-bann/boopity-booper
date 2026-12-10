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
});
