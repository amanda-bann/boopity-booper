// Tileable backgrounds drawn with Phaser Graphics at runtime (no image files).
//
// makeBackgroundTexture() is what the game uses today: a soft green wash. Options A–D below
// are the older patterned tiles from design/options.html, kept but unused.
//
// Every motif is drawn with solid, pre-blended colours (no alpha), so overlapping shapes
// never show darker seams. Motifs that cross a tile edge are drawn again on the opposite
// edge, so the tile wraps without a visible join.
import { PALETTE, hex } from '../palette.js';
import { GAME_WIDTH, GAME_HEIGHT, SCREEN_BGS } from '../config.js';

// Amanda's photos, one per screen (SCREEN_BGS in config.js). Boot loads each painting once,
// keyed by its name; addBackground() draws the screen's painting, or the generated green
// wash below if it didn't load.
const PARAMS = import.meta.env?.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
const SAFE_NAME = /^[a-z0-9-]+$/;

/** The painting a screen uses: SCREEN_BGS, or (dev) ?<screen>bg=<name>. */
export function paintingFor(screen) {
  const tryName = PARAMS?.get(`${screen}bg`);
  return tryName && SAFE_NAME.test(tryName) ? tryName : SCREEN_BGS[screen] ?? null;
}
/** Texture key for a painting. */
export const paintingKey = (name) => `bg-${name}`;

// ---- FALLBACK: a soft wash of green (Amanda, Dec 4). No pattern. ----
// One full-screen texture: a lighter glow up top, easing to a brighter green at the
// edges and bottom. Now only shows if a painting fails to load.
export function makeBackgroundTexture(scene, key = 'bg-tile', palette = PALETTE) {
  if (scene.textures.exists(key)) return key;
  const w = GAME_WIDTH;
  const h = GAME_HEIGHT;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return key;
  const ctx = tex.getContext();
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, w, h);
  // Brighter green rising from the bottom, very gently.
  const rise = ctx.createLinearGradient(0, h, 0, h * 0.35);
  rise.addColorStop(0, rgba(palette.bgDeep, 0.55));
  rise.addColorStop(1, rgba(palette.bgDeep, 0));
  ctx.fillStyle = rise;
  ctx.fillRect(0, 0, w, h);
  // A soft light glow, upper middle.
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.3, 0, w * 0.5, h * 0.3, h * 0.55);
  glow.addColorStop(0, rgba(palette.white, 0.55));
  glow.addColorStop(1, rgba(palette.white, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  // Slightly deeper corners, so the wash has edges like paper.
  const edge = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.35, w * 0.5, h * 0.5, h * 0.8);
  edge.addColorStop(0, rgba(palette.bgDeep, 0));
  edge.addColorStop(1, rgba(palette.bgDeep, 0.35));
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);
  tex.refresh();
  return key;
}

/** '#RRGGBB' + alpha -> 'rgba(r, g, b, a)' for canvas gradients. */
function rgba(c, a) {
  const n = hex(c);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

// ---- Helpers (pure; only use Graphics methods: fillStyle, fillRect, fillCircle,
// fillTriangle, fillPoints). design/options.html mirrors this section. ----

/** Blend colour b over a by t (0..1). Returns a 0xRRGGBB number. */
export function mix(a, b, t) {
  const x = hex(a);
  const y = hex(b);
  const ch = (sh) => Math.round(((x >> sh) & 255) * (1 - t) + ((y >> sh) & 255) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

const rot = (cx, cy, dx, dy, a) => ({
  x: cx + dx * Math.cos(a) - dy * Math.sin(a),
  y: cy + dx * Math.sin(a) + dy * Math.cos(a),
});

const ellipsePts = (cx, cy, rx, ry, a, n = 24) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return rot(cx, cy, Math.cos(t) * rx, Math.sin(t) * ry, a);
  });

function paw(g, cx, cy, size, a) {
  const pad = rot(cx, cy, 0, size * 0.28, a);
  g.fillPoints(ellipsePts(pad.x, pad.y, size * 0.42, size * 0.34, a), true);
  for (const [dx, dy, r] of [[-0.46, -0.16, 0.15], [-0.17, -0.44, 0.16], [0.17, -0.44, 0.16], [0.46, -0.16, 0.15]]) {
    const p = rot(cx, cy, dx * size, dy * size, a);
    g.fillCircle(p.x, p.y, r * size);
  }
}

function heart(g, cx, cy, r) {
  g.fillCircle(cx - r * 0.5, cy - r * 0.25, r * 0.56);
  g.fillCircle(cx + r * 0.5, cy - r * 0.25, r * 0.56);
  g.fillTriangle(cx - r * 1.04, cy - r * 0.05, cx + r * 1.04, cy - r * 0.05, cx, cy + r);
}

function bone(g, cx, cy, len, th, a) {
  const h = len / 2;
  g.fillPoints([rot(cx, cy, -h, -th / 2, a), rot(cx, cy, h, -th / 2, a), rot(cx, cy, h, th / 2, a), rot(cx, cy, -h, th / 2, a)], true);
  for (const [dx, dy] of [[-h, -th * 0.55], [-h, th * 0.55], [h, -th * 0.55], [h, th * 0.55]]) {
    const p = rot(cx, cy, dx, dy, a);
    g.fillCircle(p.x, p.y, th * 0.62);
  }
}

/** Draw a motif at (x, y) and again wherever it would wrap round the tile edge. */
function wrapped(s, x, y, reach, drawAt) {
  for (const ox of [-s, 0, s]) {
    for (const oy of [-s, 0, s]) {
      const px = x + ox;
      const py = y + oy;
      if (px + reach >= 0 && px - reach <= s && py + reach >= 0 && py - reach <= s) drawAt(px, py);
    }
  }
}

/**
 * Background candidates. Each has a tile size and a pure draw(g, palette) that only
 * calls Graphics-style methods, so it can be checked outside Phaser.
 */
export const BACKGROUND_OPTIONS = {
  A: {
    label: 'Soft dots',
    size: 160,
    draw(g, p) {
      const s = 160;
      g.fillStyle(hex(p.bg), 1).fillRect(0, 0, s, s);
      g.fillStyle(mix(p.bg, p.bgDeep, 0.6), 1);
      wrapped(s, 0, 0, 14, (x, y) => g.fillCircle(x, y, 14));
      g.fillCircle(80, 80, 14);
      g.fillStyle(mix(p.bg, p.accentSoft, 0.8), 1);
      g.fillCircle(80, 0, 7).fillCircle(80, 160, 7).fillCircle(0, 80, 7).fillCircle(160, 80, 7);
      g.fillStyle(mix(p.bg, p.button, 0.55), 1);
      g.fillCircle(40, 40, 3.5).fillCircle(120, 120, 3.5);
    },
  },
  B: {
    label: 'Paw prints',
    size: 200,
    draw(g, p) {
      const s = 200;
      g.fillStyle(hex(p.bg), 1).fillRect(0, 0, s, s);
      g.fillStyle(mix(p.bg, p.bgDeep, 0.7), 1);
      paw(g, 52, 58, 46, -0.35);
      paw(g, 150, 152, 46, 0.3);
      g.fillStyle(mix(p.bg, p.accentSoft, 0.75), 1);
      g.fillCircle(150, 50, 5).fillCircle(48, 150, 5);
    },
  },
  C: {
    label: 'Bones and hearts',
    size: 180,
    draw(g, p) {
      const s = 180;
      g.fillStyle(hex(p.bg), 1).fillRect(0, 0, s, s);
      g.fillStyle(mix(p.bg, p.white, 0.75), 1);
      bone(g, 45, 45, 50, 13, -0.55);
      bone(g, 135, 135, 50, 13, 0.55);
      g.fillStyle(mix(p.bg, p.accentSoft, 0.9), 1);
      heart(g, 135, 45, 17);
      heart(g, 45, 135, 17);
    },
  },
  D: {
    label: 'Candy stripes',
    size: 120,
    draw(g, p) {
      const s = 120;
      const period = 40;
      g.fillStyle(hex(p.bg), 1).fillRect(0, 0, s, s);
      const band = (offset, w, color) => {
        g.fillStyle(color, 1);
        for (let c = offset - s; c < 2 * s; c += period) {
          g.fillPoints([{ x: c, y: 0 }, { x: c + w, y: 0 }, { x: c + w - s, y: s }, { x: c - s, y: s }], true);
        }
      };
      band(0, 18, mix(p.bg, p.bgDeep, 0.5));
      band(27, 4, mix(p.bg, p.accentSoft, 0.7));
    },
  },
};

function generate(scene, key, id, palette) {
  if (scene.textures.exists(key)) return key;
  const opt = BACKGROUND_OPTIONS[id];
  const g = scene.add.graphics();
  opt.draw(g, palette);
  g.generateTexture(key, opt.size, opt.size);
  g.destroy();
  return key;
}

// One generator per option. Same shape as makeBackgroundTexture, plus an optional palette.
export const makeBackgroundA = (scene, key = 'bg-tile', palette = PALETTE) => generate(scene, key, 'A', palette);
export const makeBackgroundB = (scene, key = 'bg-tile', palette = PALETTE) => generate(scene, key, 'B', palette);
export const makeBackgroundC = (scene, key = 'bg-tile', palette = PALETTE) => generate(scene, key, 'C', palette);
export const makeBackgroundD = (scene, key = 'bg-tile', palette = PALETTE) => generate(scene, key, 'D', palette);
