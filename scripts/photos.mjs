// npm run photos                          every raw-photos/<dog>/ folder
// npm run photos -- <dog>                 just raw-photos/<dog>/
// npm run photos -- <dog> <file> [...]    the named files in raw-photos/, in that order
//
// Reads raw photos (gitignored, they keep their original EXIF/GPS),
// and writes cleaned copies to public/assets/dogs/<dog>-<n>.webp:
//   - HEIC converted with macOS sips (sharp's prebuilt build can't read HEIC),
//   - auto-rotated from EXIF orientation,
//   - cut-outs (transparent PNGs from Photoshop) trimmed to the dog,
//   - resized to at most 720 px on the long side,
//   - WebP quality 80,
//   - ALL metadata stripped (sharp drops EXIF/XMP/ICC/IPTC unless asked to keep it).
import sharp from 'sharp';
import { readdir, mkdir, stat, mkdtemp, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const RAW = path.join(ROOT, 'raw-photos');
const OUT = path.join(ROOT, 'public/assets/dogs');
const MAX = 720;
const EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.tif', '.tiff']);

const [onlyDog, ...namedFiles] = process.argv.slice(2);

async function dogsToProcess() {
  if (onlyDog) return [onlyDog];
  const entries = await readdir(RAW, { withFileTypes: true }).catch(() => []);
  // raw-photos/picks/ holds the source JPGs for Photoshop, not finished cut-outs;
  // raw-photos/background/ and title/ hold Amanda's painted art, not dogs.
  const notDogs = new Set(['picks', 'background', 'title']);
  return entries.filter((e) => e.isDirectory() && !notDogs.has(e.name)).map((e) => e.name);
}

// sharp's prebuilt binaries cannot decode HEIC, so convert those with macOS `sips` first.
// The temporary JPEG still has EXIF; sharp drops it below, and the temp dir is deleted.
let tmp;
async function readable(file) {
  if (!/\.hei[cf]$/i.test(file)) return file;
  tmp ??= await mkdtemp(path.join(tmpdir(), 'boopity-'));
  const out = path.join(tmp, path.basename(file).replace(/\.[^.]+$/, '.jpg'));
  execFileSync('sips', ['-s', 'format', 'jpeg', file, '--out', out], { stdio: 'ignore' });
  return out;
}

async function processDog(dog) {
  const src = namedFiles.length ? RAW : path.join(RAW, dog);
  const files = namedFiles.length
    ? namedFiles
    : (await readdir(src)).filter((f) => EXTS.has(path.extname(f).toLowerCase())).sort();
  if (!files.length) {
    console.warn(`No photos found in ${src}`);
    return;
  }
  await mkdir(OUT, { recursive: true });
  let n = 0;
  for (const f of files) {
    n += 1;
    const out = path.join(OUT, `${dog.toLowerCase()}-${n}.webp`);
    try {
      const input = await readable(path.join(src, f));
      const { hasAlpha } = await sharp(input).metadata();
      let img = sharp(input).rotate(); // apply EXIF orientation before metadata is dropped
      // Cut-outs: drop the transparent margin so the dog fills its image (and the play bounds).
      if (hasAlpha) img = sharp(await img.toBuffer()).trim({ threshold: 1 });
      const info = await img
        .resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80, alphaQuality: 90 }) // keeps transparency
        .toFile(out); // no .withMetadata(): output carries no EXIF/GPS
      const kb = ((await stat(out)).size / 1024).toFixed(0);
      console.log(`${f} -> ${path.relative(ROOT, out)} (${info.width}x${info.height}, ${kb} KB)`);
    } catch (e) {
      n -= 1;
      console.warn(`Skipped ${f}: ${e.message}`);
    }
  }
}

const dogs = await dogsToProcess();
if (!dogs.length) {
  console.log('Put raw photos in raw-photos/<dog>/ (for example raw-photos/tek/) and run again.');
}
try {
  for (const dog of dogs) await processDog(dog);
} finally {
  if (tmp) await rm(tmp, { recursive: true, force: true });
}
