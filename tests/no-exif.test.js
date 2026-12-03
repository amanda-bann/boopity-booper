// Every committed image must be free of EXIF / GPS / XMP / IPTC metadata.
import { describe, it, expect } from 'vitest';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const IMAGE = /\.(jpe?g|png|webp|gif|tiff?|avif|heic)$/i;
function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : IMAGE.test(f) ? [p] : [];
  });
}

const images = ['public', 'src'].flatMap((d) => walk(path.resolve(d)));

describe('committed images carry no metadata', () => {
  it('finds images to check', () => expect(images.length).toBeGreaterThan(0));
  it.each(images.map((p) => [path.relative(process.cwd(), p)]))('%s', async (rel) => {
    const meta = await sharp(rel).metadata();
    expect(meta.exif, 'EXIF').toBeUndefined();
    expect(meta.xmp, 'XMP').toBeUndefined();
    expect(meta.iptc, 'IPTC').toBeUndefined();
  });
});
