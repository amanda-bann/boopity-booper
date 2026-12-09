// npm run backgrounds                 every painting in raw-photos/background/, sorted by name
//                                     BB-bkgrnd-<name>.png -> bg-<name>.jpg (the sunset, wash-1, is
//                                     the main painting, bg-1.jpg). SCREEN_BGS in src/config.js says
//                                     which screen uses which; ?bg=<name> tries one in place of the
//                                     sunset (dev).
// npm run backgrounds -- compare      also writes top / centre / bottom crops for ?bgcrop=
//
// Amanda paints the backgrounds (iPhone-shaped, about 1206 x 2622). The game is 720 x 1280,
// a little shorter, so each painting is:
//   - trimmed by EDGE px on every side (the export has a thin pale line round the edge),
//   - scaled to 720 wide and cropped to 1280 tall at CROP (top | centre | bottom),
//   - written as public/assets/ui/bg-<n>.jpg (JPEG quality 85, about 30 KB; no metadata).
import sharp from 'sharp';
import { readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const RAW = path.join(ROOT, 'raw-photos/background');
const OUT = path.join(ROOT, 'public/assets/ui');
const COMPARE = path.join(OUT, 'bg-compare');
const W = 720;
const H = 1280;
const EDGE = 3;
const CROP = 'bottom'; // Amanda's pick (Dec 6); compare others with ?bgcrop=
const CROPS = { moon: 'centre' }; // per painting, where it isn't CROP (Amanda, Dec 9)
const EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.tif', '.tiff']);

const compare = process.argv.includes('compare');
const MAIN = /wash-1/i; // the sunset, bg-1.jpg
const slug = (f) =>
  path
    .parse(f)
    .name.replace(/^BB-bkgrnd-?/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

async function render(file, position, out) {
  const meta = await sharp(file).metadata();
  const trimmed = await sharp(file)
    .extract({ left: EDGE, top: EDGE, width: meta.width - 2 * EDGE, height: meta.height - 2 * EDGE })
    .flatten({ background: '#ffffff' })
    .png()
    .toBuffer();
  const info = await sharp(trimmed)
    .resize(W, H, { fit: 'cover', position })
    .jpeg({ quality: 85, mozjpeg: true })
    .toFile(out);
  console.log(`  ${path.relative(ROOT, out)}  ${(info.size / 1024).toFixed(0)} KB`);
}

const files = (await readdir(RAW).catch(() => []))
  .filter((f) => EXTS.has(path.extname(f).toLowerCase()))
  .sort();
if (!files.length) {
  console.error('No paintings in raw-photos/background/');
  process.exit(1);
}
await mkdir(OUT, { recursive: true });
if (compare) await mkdir(COMPARE, { recursive: true });
for (const f of files) {
  const name = MAIN.test(f) ? 'bg-1' : `bg-${slug(f)}`;
  console.log(`${f} -> ${name}`);
  const src = path.join(RAW, f);
  await render(src, CROPS[name.slice(3)] ?? CROP, path.join(OUT, `${name}.jpg`));
  if (compare) {
    for (const pos of ['top', 'centre', 'bottom']) await render(src, pos, path.join(COMPARE, `${name}-${pos}.jpg`));
  }
}
