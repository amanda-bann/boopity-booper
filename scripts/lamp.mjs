// npm run lamp                  Amanda's lava lamp (raw-photos/background/lava-lamp/) -> Lamp mode assets
// npm run lamp -- --raw <dir>   the same, reading the raw files from another folder
//
// Reads (gitignored, Amanda's own; never written to):
//   lava-lamp.png          the lamp: cap and base, glass see-through (3213 x 5712)
//   lava-lamp-glass.png    the glass only, same alignment
//   lava-lamp-reflections.png  optional; if missing, soft white streaks are generated
//   IMG_5693.heic          the room photo for the backdrop (converted with macOS sips)
// Writes, all at game scale (the whole lamp LAMP_H px tall):
//   public/assets/lamp/lamp.webp         cap + base, alpha
//   public/assets/lamp/glass.png         glass mask, white on transparent
//   public/assets/lamp/reflections.webp  white streaks, clipped to the glass
//   public/assets/lamp/glass.json        { width, height, lampTop, lampBottom, glass: glassProfile }
//   public/assets/ui/bg-lamp-room.jpg    720 x 1280, blurred and dimmed
import sharp from 'sharp';
import { mkdir, mkdtemp, rm, writeFile, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DEFAULT_RAW = 'raw-photos/background/lava-lamp';
const OUT = path.join(ROOT, 'public/assets/lamp');
const BG_OUT = path.join(ROOT, 'public/assets/ui/bg-lamp-room.jpg');
const LAMP_H = 1150; // the whole lamp, in game px (the game is 720 x 1280)
const ROOM_PHOTO = 'IMG_5693.heic';

/**
 * Outline of the glass: rows every `step` px from the first to the last row with any pixel at or
 * above `threshold`, as [y, left, right] (outermost opaque x), widened by `grow` px each side
 * (covers the hairline at the cap join) but never past the image.
 */
export function glassProfile(alpha, width, height, { step = 4, grow = 2, threshold = 128 } = {}) {
  const edges = (y) => {
    let left = -1;
    let right = -1;
    for (let x = 0; x < width; x++) {
      if (alpha[y * width + x] >= threshold) {
        if (left < 0) left = x;
        right = x;
      }
    }
    return left < 0 ? null : [left, right];
  };
  let top = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    if (edges(y)) {
      if (top < 0) top = y;
      bottom = y;
    }
  }
  const rows = [];
  if (top >= 0) {
    for (let y = top; y <= bottom; y += step) {
      const e = edges(y);
      if (e) rows.push([y, Math.max(0, e[0] - grow), Math.min(width - 1, e[1] + grow)]);
    }
  }
  return { top, bottom, rows };
}

// Amanda, Dec 9: reflections "just with white, that's usually how they look". frac is where the
// streak's centre sits across the glass (0 = left edge, 1 = right), as a fraction of the glass
// width at that row, so the streaks follow the taper.
const STREAKS = [
  { frac: 0.18, widthFrac: 0.05, alpha: 0.45 }, // main
  { frac: 0.28, widthFrac: 0.02, alpha: 0.3 }, // thin
  { frac: 0.82, widthFrac: 0.03, alpha: 0.2 }, // faint, far side
];
const STREAK_FADE = 0.08; // fade out over the top and bottom 8% of the glass
const STREAK_BLUR = 3; // sigma, game px

/** The three generated streaks. (profile is accepted so a future shape can depend on the glass.) */
export function reflectionStreaks(_profile) {
  return STREAKS.map((s) => ({ ...s }));
}

/** White streaks following the glass taper, soft, faded top and bottom, clipped to the mask. */
async function makeReflections(maskAlpha, width, height, profile) {
  const { top, bottom, rows } = profile;
  const span = bottom - top;
  const rgba = Buffer.alloc(width * height * 4, 255);
  for (let i = 0; i < width * height; i++) rgba[i * 4 + 3] = 0;
  for (const s of reflectionStreaks(profile)) {
    for (let y = top; y <= bottom; y++) {
      const [, left, right] = rows[Math.min(rows.length - 1, Math.round((y - top) / (rows[1]?.[0] - rows[0][0] || 1)))];
      const w = right - left;
      const t = (y - top) / span;
      const fade = Math.min(1, t / STREAK_FADE, (1 - t) / STREAK_FADE);
      const cx = left + s.frac * w;
      const half = (s.widthFrac * w) / 2;
      for (let x = Math.max(0, Math.floor(cx - half)); x <= Math.min(width - 1, Math.ceil(cx + half)); x++) {
        const a = Math.round(s.alpha * fade * 255);
        const o = (y * width + x) * 4 + 3;
        rgba[o] = Math.max(rgba[o], a);
      }
    }
  }
  const blurred = await sharp(rgba, { raw: { width, height, channels: 4 } }).blur(STREAK_BLUR).raw().toBuffer();
  for (let i = 0; i < width * height; i++) blurred[i * 4 + 3] = Math.round((blurred[i * 4 + 3] * maskAlpha[i]) / 255);
  return sharp(blurred, { raw: { width, height, channels: 4 } });
}

/** Bounding box of pixels with alpha above a small floor, in an RGBA buffer. */
function bbox(rgba, width, height, floor = 8) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3] > floor) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return { x0, y0, x1, y1 };
}

async function loadRaw(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

const report = async (file) => console.log(`  ${path.relative(ROOT, file)}  ${((await stat(file)).size / 1024).toFixed(0)} KB`);

async function makeRoom(rawDir) {
  const tmp = await mkdtemp(path.join(tmpdir(), 'bb-lamp-'));
  try {
    const jpg = path.join(tmp, 'room.jpg');
    execFileSync('sips', ['-s', 'format', 'jpeg', path.join(rawDir, ROOM_PHOTO), '--out', jpg], { stdio: 'ignore' });
    await sharp(jpg)
      .rotate() // honour the phone's orientation, then drop all metadata (no GPS)
      .resize(720, 1280, { fit: 'cover' })
      .blur(14)
      .modulate({ brightness: 0.6 })
      .jpeg({ quality: 80, mozjpeg: true })
      .toFile(BG_OUT);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

async function main() {
  const i = process.argv.indexOf('--raw');
  const rawDir = path.resolve(ROOT, i > 0 ? process.argv[i + 1] : DEFAULT_RAW);
  const lamp = await loadRaw(path.join(rawDir, 'lava-lamp.png'));
  const glass = await loadRaw(path.join(rawDir, 'lava-lamp-glass.png'));
  if (lamp.width !== glass.width || lamp.height !== glass.height) throw new Error('lava-lamp.png and lava-lamp-glass.png differ in size');

  // Crop to the union of both, then scale so the lamp is LAMP_H tall.
  const a = bbox(lamp.data, lamp.width, lamp.height);
  const b = bbox(glass.data, glass.width, glass.height);
  const box = { left: Math.min(a.x0, b.x0), top: Math.min(a.y0, b.y0) };
  box.width = Math.max(a.x1, b.x1) - box.left + 1;
  box.height = Math.max(a.y1, b.y1) - box.top + 1;
  const W = Math.round((box.width * LAMP_H) / box.height);
  const scaled = (r) =>
    sharp(r.data, { raw: { width: r.width, height: r.height, channels: 4 } }).extract(box).resize(W, LAMP_H, { kernel: 'lanczos3' });

  await mkdir(OUT, { recursive: true });
  await mkdir(path.dirname(BG_OUT), { recursive: true });
  console.log('Lamp art');

  const lampFile = path.join(OUT, 'lamp.webp');
  await scaled(lamp).webp({ quality: 82, alphaQuality: 90 }).toFile(lampFile);

  // Glass mask: white, with the glass's alpha.
  const g = await scaled(glass).raw().toBuffer();
  const alpha = new Uint8Array(W * LAMP_H);
  for (let p = 0; p < alpha.length; p++) {
    alpha[p] = g[p * 4 + 3];
    g[p * 4] = g[p * 4 + 1] = g[p * 4 + 2] = 255;
  }
  const glassFile = path.join(OUT, 'glass.png');
  await sharp(g, { raw: { width: W, height: LAMP_H, channels: 4 } }).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(glassFile);

  const profile = glassProfile(alpha, W, LAMP_H);
  const lampBounds = bbox(await scaled(lamp).raw().toBuffer(), W, LAMP_H);
  const jsonFile = path.join(OUT, 'glass.json');
  await writeFile(jsonFile, JSON.stringify({ width: W, height: LAMP_H, lampTop: lampBounds.y0, lampBottom: lampBounds.y1, glass: profile }));

  const reflFile = path.join(OUT, 'reflections.webp');
  const rawRefl = path.join(rawDir, 'lava-lamp-reflections.png');
  const hasRefl = await stat(rawRefl).then(() => true, () => false);
  if (hasRefl) {
    const r = await loadRaw(rawRefl);
    await scaled(r).webp({ quality: 80, alphaQuality: 90 }).toFile(reflFile);
  } else {
    console.log('  (no lava-lamp-reflections.png: generating white streaks)');
    await (await makeReflections(alpha, W, LAMP_H, profile)).webp({ quality: 80, alphaQuality: 90 }).toFile(reflFile);
  }

  await makeRoom(rawDir);
  for (const f of [lampFile, glassFile, reflFile, jsonFile, BG_OUT]) await report(f);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
