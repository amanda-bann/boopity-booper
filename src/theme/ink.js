// Style 1, "Hand-inked paper" (dev: ?ui=1). PLACEHOLDER for Amanda to judge, not final art.
// Shapes look drawn with a pen: irregular corners, a line that wanders a little, and a
// thinner second pass slightly off the first. Soft offset shadow instead of a hard slab.
// Each outline is seeded by its label, so it is stable; buttons "boil" between three
// drawings every ~0.6 s (classic hand-drawn animation) unless reduced motion is on.
import { PALETTE, hex } from '../palette.js';
import { GAME_WIDTH, GAME_HEIGHT, HUD_HEIGHT, UI_CHECK_R } from '../config.js';
import { classic, speaker } from './classic.js';
import { inkBoxPoints, wobble, ellipsePoints, place, hashString } from './shapes.js';
import { INK, fillShape, strokeShape, shift, checkMark, squiggle, buildResultsFromSpec, textBox, spreadHud } from './paint.js';

const box = (w, h, seed, o) => inkBoxPoints(w, h, seed, { amp: 3.6, rMin: 6, rMax: 34, step: 18, ...o });

/** Pen outline: a firm line plus a lighter retrace slightly off it. */
function inked(g, pts, retrace, width = 3.5) {
  strokeShape(g, pts, width, INK, 1);
  strokeShape(g, retrace, 1.6, INK, 0.5);
}

export const ink = {
  id: 1,
  name: 'Hand-inked paper',
  fontKey: 'a',
  pickerAlign: 'left',
  pickerTitleAngle: -1.5,
  boilMs: 600,
  boilPhases: 3,
  disabledAlpha: 0.4,

  textStyle: classic.textStyle,

  drawButton(g, { w, h, fill, pressed, disabled, seed, phase = 0 }) {
    const s = (seed + phase * 7919) >>> 0;
    const dy = pressed ? 4 : 0;
    g.clear();
    // Soft shadow, like a wash under the card; it tucks in when pressed.
    if (!disabled) fillShape(g, shift(box(w, h, seed + 1), pressed ? 2 : 5, pressed ? 4 : 8), INK, 0.16);
    const shape = shift(box(w, h, s), 0, dy);
    fillShape(g, shape, hex(fill));
    inked(g, shape, shift(box(w - 4, h - 3, s ^ 0xabc, { amp: 4.5 }), 2.5, dy + 2));
    return dy;
  },

  drawChip(scene, g, { x, y, w, h, fill, on, seed }, keep) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const shape = place(box(w, h, seed, { rMin: 14, rMax: 36 }), cx, cy);
    fillShape(g, shape, hex(fill));
    inked(g, shape, place(box(w - 4, h - 3, seed ^ 0x77, { amp: 4.5 }), cx + 2.5, cy + 2));
    if (on) {
      // Selected: gone over again with a thick pen, plus an inked tick badge (not colour alone).
      strokeShape(g, place(box(w - 6, h - 6, seed ^ 0x3131, { amp: 1.6, rMin: 14, rMax: 34 }), cx, cy), 6, INK, 1);
      const bx = x + w - 10;
      const by = y + 10;
      const badge = keep(scene.add.graphics().setDepth(2));
      const dot = place(wobble(ellipsePoints(UI_CHECK_R + 2, UI_CHECK_R, 18), seed, 1.5), bx, by);
      fillShape(badge, dot, INK);
      checkMark(badge, bx, by, UI_CHECK_R, hex(PALETTE.white), 5);
    }
    return { labelAngle: 0 };
  },

  drawBubble(g, { bw, bh, bottom, tail }) {
    const cy = bottom - bh / 2;
    const shape = place(box(bw, bh, 4242, { rMin: 18, rMax: 40, amp: 2 }), 0, cy);
    fillShape(g, shape, hex(PALETTE.white));
    inked(g, shape, place(box(bw - 3, bh - 2, 99, { amp: 3, rMin: 18, rMax: 40 }), 1.5, cy + 1));
    // A curved, off-centre tail.
    const tip = { x: -4, y: bottom + tail };
    g.fillStyle(hex(PALETTE.white), 1).fillTriangle(-24, bottom - 3, 2, bottom - 3, tip.x, tip.y);
    g.lineStyle(3.5, INK, 1);
    g.lineBetween(-24, bottom - 1, tip.x, tip.y);
    g.lineBetween(2, bottom - 1, tip.x, tip.y);
  },

  makeToast(scene, message, textStyle) {
    const t = scene.add
      .text(0, 0, message, textStyle(34, { align: 'center', wordWrap: { width: GAME_WIDTH - 180 } }))
      .setOrigin(0.5);
    const w = t.width + 64;
    const h = t.height + 44;
    const g = scene.add.graphics();
    const seed = hashString(message);
    fillShape(g, shift(box(w, h, seed + 1), 6, 8), INK, 0.16);
    const shape = box(w, h, seed);
    fillShape(g, shape, hex(PALETTE.white));
    inked(g, shape, shift(box(w - 3, h - 2, seed ^ 5, { amp: 3 }), 1.5, 1));
    return scene.add.container(GAME_WIDTH / 2, GAME_HEIGHT * 0.5, [g, t]).setDepth(1000).setAngle(-1.2);
  },

  drawMute(g, { h, muted, pressed }) {
    const dy = pressed ? 3 : 0;
    g.clear();
    if (!pressed) fillShape(g, shift(box(h * 2, h * 2 - 4, 31), 4, 7), INK, 0.16);
    const shape = shift(box(h * 2, h * 2 - 4, 30, { rMin: 20, rMax: 44 }), 0, dy);
    fillShape(g, shape, hex(muted ? PALETTE.bgDeep : PALETTE.white));
    inked(g, shape, shift(box(h * 2 - 3, h * 2 - 6, 32, { amp: 3 }), 1.5, dy + 1));
    speaker(g, -12, -2 + dy, muted, INK, 4.5);
  },

  hudBar(scene, g, { timeText, scoreText }) {
    spreadHud(timeText, scoreText);
    g.fillStyle(hex(PALETTE.bg), 0.94);
    g.fillRect(0, 0, GAME_WIDTH, HUD_HEIGHT);
    squiggle(g, 0, GAME_WIDTH, HUD_HEIGHT - 5, { amp: 2, wave: 90, width: 4, seed: 1 });
    squiggle(g, 10, GAME_WIDTH - 20, HUD_HEIGHT - 2, { amp: 1.5, wave: 70, width: 1.6, seed: 2, color: INK });
  },

  buildResults(scene, ctx) {
    const cx = GAME_WIDTH / 2;
    const y0 = GAME_HEIGHT * 0.62;
    return buildResultsFromSpec(scene, ctx, {
      title: { x: 72, y: GAME_HEIGHT * 0.2, origin: [0, 0.5], angle: -3 },
      score: { x: cx + 12, y: GAME_HEIGHT * 0.345 },
      name: { x: cx, y: GAME_HEIGHT * 0.47 },
      again: { x: cx - 34, y: y0 },
      home: { x: cx + 44, y: y0 + ctx.buttonH + 44 },
      decorate(sc, g, { scoreText, nameText }) {
        // Pen emphasis: a firm stroke under the score and a lighter second pass.
        const b = textBox(scoreText);
        const x0 = Math.max(24, b.cx - b.w / 2 - 6);
        const x1 = Math.min(GAME_WIDTH - 24, b.cx + b.w / 2 + 10);
        squiggle(g, x0, x1, b.cy + b.h / 2 + 4, { amp: 3, wave: 120, width: 6, seed: 5 });
        squiggle(g, x0 + 24, x1 - 4, b.cy + b.h / 2 + 15, { amp: 2.5, wave: 90, width: 2.5, seed: 9 });
        if (nameText) {
          // A loose loop around the dog's name, drawn twice.
          const n = textBox(nameText, 26, 14);
          const rx = Math.min((n.w / 2) * 1.25, GAME_WIDTH / 2 - 16);
          for (const [seed, width, alpha] of [[11, 3.5, 1], [12, 1.8, 0.5]]) {
            g.lineStyle(width, INK, alpha);
            g.strokePoints(place(wobble(ellipsePoints(rx, (n.h / 2) * 1.3, 40), seed, 4), n.cx, n.cy, -3), true, true);
          }
        }
      },
    });
  },
};
