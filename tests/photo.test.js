import { describe, it, expect, vi } from 'vitest';
import sharp from 'sharp';
import { processPhoto, fitWithin, PhotoError, cropPhoto, encodeCanvas } from '../src/byod/photo.js';

describe('fitWithin', () => {
  it('fits a 4032x3024 phone photo to 720 on the long side', () => {
    expect(fitWithin(4032, 3024)).toEqual({ width: 720, height: 540 });
    expect(fitWithin(3024, 4032)).toEqual({ width: 540, height: 720 });
  });
  it('never scales up', () => expect(fitWithin(300, 200)).toEqual({ width: 300, height: 200 }));
});

// The browser does the decoding and encoding; these fakes record what processPhoto asks for.
function fakeDeps({ bitmap = { width: 4032, height: 3024, close: vi.fn() }, webp = true, decodeFails = false } = {}) {
  const drawn = [];
  const calls = { decodeOptions: null, encodes: [] };
  return {
    calls,
    drawn,
    deps: {
      decode: async (file) => {
        if (decodeFails) throw new DOMException('bad image', 'InvalidStateError');
        calls.decodeFile = file;
        return bitmap;
      },
      makeCanvas: (w, h) => ({ width: w, height: h, getContext: () => ({ drawImage: (...a) => drawn.push(a) }) }),
      toBlob: async (canvas, type) => {
        calls.encodes.push(type);
        const out = type === 'image/webp' && !webp ? 'image/png' : type;
        return new Blob([new Uint8Array(10)], { type: out });
      },
    },
  };
}

const gpsFile = () => new Blob([new Uint8Array(100)], { type: 'image/jpeg' });

describe('processPhoto', () => {
  it('resizes to at most 720 px and re-encodes as WebP', async () => {
    const f = fakeDeps();
    const original = gpsFile();
    const out = await processPhoto(original, f.deps);
    expect(out).toMatchObject({ width: 720, height: 540 });
    expect(out.blob.type).toBe('image/webp');
    expect(out.blob).not.toBe(original); // the original file (with its EXIF) is never returned
    expect(f.drawn[0].slice(1)).toEqual([0, 0, 720, 540]);
  });
  it('falls back to JPEG where WebP encoding is not supported', async () => {
    const f = fakeDeps({ webp: false });
    const out = await processPhoto(gpsFile(), f.deps);
    expect(out.blob.type).toBe('image/jpeg');
  });
  it('closes the decoded bitmap', async () => {
    const f = fakeDeps();
    const bitmap = { width: 10, height: 10, close: vi.fn() };
    await processPhoto(gpsFile(), fakeDeps({ bitmap }).deps);
    expect(bitmap.close).toHaveBeenCalled();
  });
  it('gives a friendly error for files the browser cannot decode', async () => {
    await expect(processPhoto(gpsFile(), fakeDeps({ decodeFails: true }).deps)).rejects.toThrow(
      "That photo didn't work — try another",
    );
    await expect(processPhoto(new Blob(['x'], { type: 'text/plain' }), fakeDeps().deps)).rejects.toBeInstanceOf(
      PhotoError,
    );
  });
});

// Real pixels: the same "re-encode from pixels" approach drops EXIF/GPS and applies orientation.
describe('re-encoding from pixels (sharp stands in for the canvas)', () => {
  it('a photo with GPS + orientation 6 comes out upright with no metadata', async () => {
    // 40x20 landscape pixels tagged "rotate 90° CW" (orientation 6) with GPS EXIF
    const withExif = await sharp({ create: { width: 40, height: 20, channels: 3, background: '#a33' } })
      .jpeg()
      .withExif({ IFD0: { Make: 'TestPhone' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '51/1 30/1 0/1' } })
      .toBuffer();
    const tagged = await sharp(withExif).withMetadata({ orientation: 6 }).toBuffer();
    const before = await sharp(tagged).metadata();
    expect(before.exif).toBeDefined();
    expect(before.orientation).toBe(6);

    // Decode upright (like imageOrientation: 'from-image'), take raw pixels, re-encode.
    const { data, info } = await sharp(tagged).rotate().raw().toBuffer({ resolveWithObject: true });
    const out = await sharp(data, { raw: info }).webp({ quality: 80 }).toBuffer();
    const after = await sharp(out).metadata();
    expect(after.exif).toBeUndefined();
    expect(after.orientation).toBeUndefined();
    expect([after.width, after.height]).toEqual([20, 40]); // rotated upright
  });
});

describe('cropPhoto (crop step)', () => {
  it('draws only the crop frame, in whole pixels, and re-encodes as WebP', async () => {
    const f = fakeDeps();
    const source = { tag: 'processed photo' };
    const out = await cropPhoto(source, 720, 540, { x: 100.4, y: 50.6, w: 300.2, h: 400 }, f.deps);
    expect(out).toMatchObject({ width: 301, height: 400 }); // right edge 400.6 rounds to 401
    expect(out.blob.type).toBe('image/webp');
    expect(f.drawn[0]).toEqual([source, 100, 51, 301, 400, 0, 0, 301, 400]);
  });
  it('keeps the frame inside the photo', async () => {
    const f = fakeDeps();
    await cropPhoto({}, 720, 540, { x: -20, y: 500, w: 9999, h: 100 }, f.deps);
    const [, sx, sy, sw, sh] = f.drawn[0];
    expect(sx).toBe(0);
    expect(sx + sw).toBeLessThanOrEqual(720);
    expect(sy + sh).toBeLessThanOrEqual(540);
  });
  it('falls back to JPEG like processPhoto', async () => {
    const out = await cropPhoto({}, 720, 540, { x: 0, y: 0, w: 100, h: 100 }, fakeDeps({ webp: false }).deps);
    expect(out.blob.type).toBe('image/jpeg');
  });
  it('turns canvas failures into the friendly PhotoError', async () => {
    const deps = { ...fakeDeps().deps, makeCanvas: () => { throw new Error('out of memory'); } };
    await expect(cropPhoto({}, 720, 540, { x: 0, y: 0, w: 100, h: 100 }, deps)).rejects.toBeInstanceOf(PhotoError);
  });
});

describe('encodeCanvas', () => {
  it('cut-outs fall back to PNG (keeps transparency), not JPEG', async () => {
    const f = fakeDeps({ webp: false });
    const blob = await encodeCanvas({}, f.deps, { alpha: true });
    expect(blob.type).toBe('image/png');
    expect(f.calls.encodes).toEqual(['image/webp', 'image/png']);
  });
  it('throws PhotoError when nothing can be encoded', async () => {
    await expect(encodeCanvas({}, { toBlob: async () => null })).rejects.toBeInstanceOf(PhotoError);
  });
});

describe('processPhoto limits (security review)', () => {
  it('refuses files over about 40 MB before decoding', async () => {
    const f = fakeDeps();
    const decode = vi.fn(f.deps.decode);
    const huge = { type: 'image/jpeg', size: 41 * 1024 * 1024 };
    await expect(processPhoto(huge, { ...f.deps, decode })).rejects.toThrow("That photo didn't work — try another");
    expect(decode).not.toHaveBeenCalled();
  });
  it('releases the canvas after encoding', async () => {
    const canvases = [];
    const f = fakeDeps();
    const deps = { ...f.deps, makeCanvas: (w, h) => (canvases.push(f.deps.makeCanvas(w, h)), canvases.at(-1)) };
    await processPhoto(gpsFile(), deps);
    await cropPhoto({}, 720, 540, { x: 0, y: 0, w: 100, h: 100 }, deps);
    expect(canvases.map((c) => [c.width, c.height])).toEqual([[0, 0], [0, 0]]);
  });
});
