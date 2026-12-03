import { describe, it, expect, vi } from 'vitest';
import { sameOriginFetch, withSameOriginFetch } from '../src/byod/netguard.js';

const ORIGIN = 'https://amanda.example';

describe('sameOriginFetch', () => {
  it('passes same-origin and relative URLs', async () => {
    const f = vi.fn(async () => 'ok');
    const g = sameOriginFetch(f, ORIGIN);
    await expect(g('/boopity-booper/vendor/mediapipe/deeplab_v3.tflite')).resolves.toBe('ok');
    await expect(g(new URL(`${ORIGIN}/x.wasm`))).resolves.toBe('ok');
    await expect(g({ url: `${ORIGIN}/y` })).resolves.toBe('ok');
    expect(f).toHaveBeenCalledTimes(3);
  });
  it("refuses MediaPipe's usage logger and any other origin", async () => {
    const f = vi.fn();
    const blocked = vi.fn();
    const g = sameOriginFetch(f, ORIGIN, blocked);
    await expect(g('https://odml.pa.googleapis.com/v1/log', { method: 'POST' })).rejects.toThrow(/Blocked/);
    await expect(g('//cdn.jsdelivr.net/npm/x')).rejects.toThrow(/Blocked/);
    expect(f).not.toHaveBeenCalled();
    expect(blocked).toHaveBeenCalledWith('https://odml.pa.googleapis.com');
  });
});

describe('withSameOriginFetch', () => {
  it('guards fetch only while the task runs, then restores it', async () => {
    const original = vi.fn(async () => 'ok');
    const g = { fetch: original, location: { origin: ORIGIN } };
    let during;
    const out = await withSameOriginFetch(async () => {
      during = g.fetch;
      await expect(g.fetch('https://odml.pa.googleapis.com/v1/log')).rejects.toThrow();
      return 42;
    }, g);
    expect(out).toBe(42);
    expect(during).not.toBe(original);
    expect(g.fetch).toBe(original);
  });
  it('restores fetch even when the task fails', async () => {
    const original = vi.fn();
    const g = { fetch: original, location: { origin: ORIGIN } };
    await expect(withSameOriginFetch(async () => Promise.reject(new Error('boom')), g)).rejects.toThrow('boom');
    expect(g.fetch).toBe(original);
  });
});
