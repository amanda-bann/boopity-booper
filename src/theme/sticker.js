// The die-cut sticker look (Amanda's pick, Dec 4, 2026). Drawn in code for now; Amanda
// may replace pieces with her own hand-made art later.
// Every control is a printed sticker: a white die-cut margin, a thin printed ink edge,
// a soft layered shadow (no hard slab), and a small seeded tilt so nothing sits
// perfectly square. Dog chips are luggage tags with a punched hole. Tilts are static:
// nothing sways, so reduced motion needs no special case.
import { PALETTE, FONT, hex } from '../palette.js';
import { GAME_WIDTH, GAME_HEIGHT, UI_CHECK_R } from '../config.js';
import { roundedRectPoints, tagPoints, seededAngle, place, ellipsePoints } from './shapes.js';
const TAG_HOLE = '#DCC0D4'; // rosy lavender, the page colour before it went black
import { INK, fillShape, strokeShape, checkMark, buildResultsFromSpec, textBox, spreadHud } from './paint.js';

const BORDER = 5; // the white die-cut margin (was 9; Amanda, Dec 6: dial back the white)
const WHITE = hex(PALETTE.white);

const rounded = (r) => (w, h) => roundedRectPoints(w, h, Math.min(r, h / 2), { step: 1e9 });
const tag = (w, h) => tagPoints(w, h, 24, 12);

/**
 * Draw one sticker. shapeFn(w, h) returns an outline centred on (0, 0); the die-cut
 * margin is the same shape BORDER px bigger all round (not a scaled copy, so it stays even).
 */
export function drawSticker(g, shapeFn, { cx = 0, cy = 0, w, h, angle = 0, fill, line = 2.5, lift = 1, shadow = true }) {
  if (shadow) {
    // Three soft layers fake a blur; lift 0..1 (pressed stickers sit flatter).
    for (const [d, oy, a] of [[2, 4, 0.08], [5, 8, 0.06], [9, 13, 0.04]]) {
      fillShape(g, place(shapeFn(w + 2 * (BORDER + d), h + 2 * (BORDER + d)), cx, cy + oy * lift, angle), INK, a);
    }
  }
  fillShape(g, place(shapeFn(w + 2 * BORDER, h + 2 * BORDER), cx, cy, angle), WHITE);
  const face = place(shapeFn(w, h), cx, cy, angle);
  fillShape(g, face, hex(fill));
  if (line) strokeShape(g, face, line, INK, 1);
}

/** CSS font-family list: the UI font first, then the system stack while it loads or if it fails. */
export const fontStack = (font) => (font ? `"${font.family}", ${FONT}` : FONT);

/** The speaker glyph for the mute button (cx, cy = the cone's middle). */
export function speaker(g, cx, cy, muted, ink, line = 5) {
  g.fillStyle(ink, 1);
  g.fillRect(cx - 18, cy - 10, 12, 20);
  g.fillTriangle(cx - 8, cy - 10, cx + 10, cy - 24, cx + 10, cy + 24);
  g.fillTriangle(cx - 8, cy - 10, cx + 10, cy + 24, cx - 8, cy + 10);
  g.lineStyle(line, ink, 1);
  if (muted) {
    g.lineBetween(cx + 20, cy - 12, cx + 40, cy + 12);
    g.lineBetween(cx + 20, cy + 12, cx + 40, cy - 12);
  } else {
    g.beginPath();
    g.arc(cx + 10, cy, 14, -Math.PI / 4, Math.PI / 4);
    g.strokePath();
    g.beginPath();
    g.arc(cx + 10, cy, 26, -Math.PI / 4, Math.PI / 4);
    g.strokePath();
  }
}

export const sticker = {
  name: 'Die-cut sticker',
  disabledAlpha: 0.45,

  /** Phaser text style. Bold only maps to a weight the font really has (no faux bold). */
  textStyle(size, extra = {}, font = null) {
    const style = { fontFamily: fontStack(font), fontSize: `${size}px`, color: PALETTE.text, fontStyle: 'bold', ...extra };
    if (font && style.fontStyle === 'bold') style.fontStyle = font.bold;
    return style;
  },

  buttonAngle: (seed) => seededAngle(seed, 2.4, 0.9),

  drawButton(g, { w, h, fill, pressed, disabled }) {
    g.clear();
    const dy = pressed ? 3 : 0;
    drawSticker(g, rounded(18), { cy: dy, w, h, fill, lift: pressed ? 0.35 : 1, shadow: !disabled });
    return dy;
  },

  drawChip(scene, g, { x, y, w, h, fill, on, seed }, keep) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    // Tilt kept small so the tag stays inside its (unrotated) tap zone.
    const angle = seededAngle(seed, 2.2, 0.7);
    drawSticker(g, tag, { cx, cy, w, h, angle, fill, line: on ? 6 : 2.5 });
    // Punched hole near the pointed end.
    const hole = place([{ x: -w / 2 + 15, y: 0 }], cx, cy, angle)[0];
    g.fillStyle(hex(TAG_HOLE), 1).fillCircle(hole.x, hole.y, 6); // rose (Amanda, Dec 9; was pale green). Kept rose when the page went black.
    g.lineStyle(2, INK, 1).strokeCircle(hole.x, hole.y, 6);
    if (on) {
      // Selected: heavier printed edge plus a round tick sticker (not colour alone).
      const b = place([{ x: w / 2 - 6, y: -h / 2 + 6 }], cx, cy, angle)[0];
      const badge = keep(scene.add.graphics().setDepth(2));
      const circle = (cw) => ellipsePoints(cw / 2, cw / 2, 28);
      drawSticker(badge, circle, { cx: b.x, cy: b.y, w: UI_CHECK_R * 2, h: UI_CHECK_R * 2, fill: PALETTE.text, line: 0, angle: 0 });
      checkMark(badge, b.x, b.y, UI_CHECK_R, WHITE, 5);
    }
    return { labelAngle: angle, labelDx: 8 };
  },

  drawBubble(g, { bw, bh, bottom, tail }) {
    const cy = bottom - bh / 2;
    // Tail first (its die-cut margin and shadow tuck under the body).
    g.fillStyle(INK, 0.07).fillTriangle(-26, bottom, 12, bottom, -12, bottom + tail + BORDER + 8);
    g.fillStyle(WHITE, 1).fillTriangle(-34, bottom - 4, 20, bottom - 4, -12, bottom + tail + BORDER);
    drawSticker(g, rounded(22), { cy, w: bw, h: bh, fill: PALETTE.accentSoft });
    g.fillStyle(hex(PALETTE.accentSoft), 1).fillTriangle(-22, bottom - 2, 8, bottom - 2, -12, bottom + tail);
    g.lineStyle(2.5, INK, 1);
    g.lineBetween(-22, bottom, -12, bottom + tail);
    g.lineBetween(8, bottom, -12, bottom + tail);
  },

  makeToast(scene, message, textStyle) {
    const t = scene.add
      .text(0, 0, message, textStyle(34, { align: 'center', wordWrap: { width: GAME_WIDTH - 200 } }))
      .setOrigin(0.5);
    const g = scene.add.graphics();
    drawSticker(g, rounded(20), { w: t.width + 60, h: t.height + 40, fill: PALETTE.accentSoft });
    return scene.add.container(GAME_WIDTH / 2, GAME_HEIGHT * 0.5, [g, t]).setDepth(1000).setAngle(-2);
  },

  drawMute(g, { h, muted, pressed }) {
    g.clear();
    const dy = pressed ? 3 : 0;
    const circle = (cw) => ellipsePoints(cw / 2, cw / 2, 40);
    const d = h * 2 - BORDER * 2 - 4;
    drawSticker(g, circle, { cy: dy, w: d, h: d, fill: muted ? PALETTE.bgDeep : PALETTE.white, lift: pressed ? 0.35 : 1 });
    speaker(g, -10, dy, muted, INK, 5);
  },

  /** No bar behind them (Amanda, Dec 6: the painted sky shows through): two stickers, one under the time and one under the score. */
  /** A plain cream sticker card (e.g. behind "Paused"). */
  drawPanel(g, { cx, cy, w, h, angle = 0 }) {
    drawSticker(g, rounded(18), { cx, cy, w, h, angle, fill: PALETTE.white });
  },

  hudBar(scene, g, { timeText, scoreText, gap = 64 }) {
    const { tm, sm } = spreadHud(timeText, scoreText, gap); // extra gap for the die-cut margins
    const ta = -2.2;
    const sa = 1.6;
    drawSticker(g, rounded(16), { cx: timeText.x + tm.w / 2, cy: timeText.y, w: tm.w + 36, h: tm.h + 12, angle: ta, fill: PALETTE.white });
    drawSticker(g, rounded(16), { cx: scoreText.x, cy: scoreText.y, w: sm.w + 36, h: sm.h + 12, angle: sa, fill: PALETTE.button });
    timeText.setAngle(ta);
    scoreText.setAngle(sa);
  },

  buildResults(scene, ctx) {
    const cx = GAME_WIDTH / 2;
    const y0 = GAME_HEIGHT * 0.62;
    return buildResultsFromSpec(scene, ctx, {
      title: { x: cx - 70, y: GAME_HEIGHT * 0.18, angle: -3 },
      score: { x: cx + 6, y: GAME_HEIGHT * 0.33, angle: 2.5 },
      name: { x: cx + 40, y: GAME_HEIGHT * 0.465, angle: -1.5 },
      again: { x: cx - 10, y: y0 },
      home: { x: cx + 24, y: y0 + ctx.buttonH + 44 },
      decorate(sc, g, { title, scoreText, nameText }) {
        const tb = textBox(title, 30, 14);
        drawSticker(g, tag, { cx: tb.cx - 8, cy: tb.cy, w: tb.w + 24, h: tb.h, angle: -3, fill: PALETTE.white });
        const sb = textBox(scoreText, 36, 10);
        drawSticker(g, rounded(44), { cx: sb.cx, cy: sb.cy, w: Math.min(sb.w, GAME_WIDTH - 60), h: sb.h, angle: 2.5, fill: PALETTE.button });
        if (nameText) {
          const nb = textBox(nameText, 28, 10);
          drawSticker(g, rounded(14), { cx: nb.cx, cy: nb.cy, w: nb.w, h: nb.h, angle: -1.5, fill: PALETTE.accentSoft });
        }
      },
    });
  },
};
