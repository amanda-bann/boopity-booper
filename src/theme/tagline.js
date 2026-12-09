// The studio sign-off at the bottom of the start screen (Amanda, Dec 6, 2026):
// "Chalantify! -we care- lofi games for the everyday" in small deep indigo script (plum until Dec 9), with a drawn
// flourish underneath and a little heart after "everyday".
// Font: Allura (Amanda's pick from Great Vibes, Parisienne, Alex Brush and Allura), SIL OFL 1.1,
// self-hosted (public/assets/fonts/allura-latin-400-normal.woff2, licence in fonts/licenses/).
import { GAME_WIDTH } from '../config.js';
import { hex } from '../palette.js';
import { SIGNOFF_COLOUR } from '../dev/colourLook.js';

export const TAGLINE_LINES = ['Chalantify! -we care-', 'lofi games for the everyday'];
export const TAGLINE_PLUM = SIGNOFF_COLOUR; // deep indigo (Amanda, Dec 9); ?signoff= to compare (src/dev/colourLook.js)
export const TAGLINE_SIZE = 38; // small: script fonts look smaller than Nunito at the same size

export const TAGLINE_FONT = { family: 'Allura', file: 'allura-latin-400-normal.woff2' };

/** Load the tagline font before the start screen draws. Always resolves, within 3 s. */
export async function loadTaglineFont(baseUrl = '/') {
  if (typeof FontFace === 'undefined' || typeof document === 'undefined') return false;
  const f = TAGLINE_FONT;
  try {
    const face = new FontFace(f.family, `url(${baseUrl}assets/fonts/${f.file}) format("woff2")`);
    await Promise.race([face.load(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3000))]);
    document.fonts.add(face);
    return true;
  } catch (e) {
    console.warn('Tagline font did not load', e);
    return false;
  }
}

/** A heart outline of about `size` px across, centred on (cx, cy). */
export function heartPoints(cx, cy, size, steps = 40) {
  const k = size / 34;
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    pts.push({
      x: cx + k * 16 * Math.sin(t) ** 3,
      y: cy - k * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
    });
  }
  return pts;
}

/** Points along a soft swash: a long gentle wave with a small curl at each end, centred on (0, 0). */
export function flourishPoints(width, { amp = 5, curl = 7, steps = 60 } = {}) {
  const pts = [];
  const half = width / 2;
  // Left curl: most of a small circle, ending where the wave begins.
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * 0.5 + (i / 14) * Math.PI * 1.5;
    pts.push({ x: -half + curl * Math.cos(a) + curl, y: -curl + curl * Math.sin(a) + curl });
  }
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push({ x: -half + curl + t * (width - 2 * curl), y: curl - amp * Math.sin(t * Math.PI * 2) * Math.sin(t * Math.PI) });
  }
  // Right curl, mirrored.
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * 0.5 - (i / 14) * Math.PI * 1.5;
    pts.push({ x: half - curl + curl * Math.cos(a) - curl + curl, y: -curl + curl * Math.sin(a) + curl });
  }
  return pts;
}

/**
 * Draw the tagline with its bottom edge at `bottom`. Returns the objects (for the caller to
 * keep and destroy) and the top edge, so the start screen can stack the rest above it.
 */
export function addTagline(scene, bottom, textStyle) {
  const f = TAGLINE_FONT;
  const style = textStyle(TAGLINE_SIZE, {
    fontFamily: `"${f.family}", cursive`,
    fontStyle: 'normal',
    color: TAGLINE_PLUM,
    align: 'center',
    lineSpacing: -8,
    padding: { x: 10, y: 6 }, // script swashes overhang their boxes
  });
  const flourishH = 16;
  const text = scene.add.text(GAME_WIDTH / 2, bottom - flourishH - 2, TAGLINE_LINES.join('\n'), style).setOrigin(0.5, 1);
  const g = scene.add.graphics();
  const w = Math.min(text.width * 0.62, 320);
  const pts = flourishPoints(w).map((p) => ({ x: GAME_WIDTH / 2 + p.x, y: bottom - flourishH / 2 + p.y - 4 }));
  g.lineStyle?.(2.5, hex(TAGLINE_PLUM), 0.85);
  g.strokePoints?.(pts, false);

  // The little heart just after the end of the second line.
  const probe = scene.add.text(0, 0, TAGLINE_LINES[1], style);
  const lineW = probe.width - 20; // minus the side padding
  probe.destroy();
  const ex = GAME_WIDTH / 2 + lineW / 2 + 16;
  const ey = text.y - text.height * 0.3;
  g.fillStyle?.(hex(TAGLINE_PLUM), 0.9);
  g.fillPoints?.(heartPoints(ex, ey, 16), true);
  return { objects: [text, g], top: text.y - text.height };
}
