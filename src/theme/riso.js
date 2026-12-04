// Style 2, "Risograph print" (dev: ?ui=2). PLACEHOLDER for Amanda to judge, not final art.
// Flat shapes with square corners, printed like a two-colour riso: the colour layer and
// the ink outline are a few px out of register, a solid offset block sits behind (orange
// for the main action, forest ink for the quieter ones), and a fine generated grain sits
// on the paper. Editorial layout: titles and the Results screen are set flush left.
import { PALETTE, hex } from '../palette.js';
import { GAME_WIDTH, GAME_HEIGHT, HUD_HEIGHT, UI_CHECK_R } from '../config.js';
import { classic, speaker } from './classic.js';
import { INK, grainTexture, checkMark, buildResultsFromSpec, textBox, spreadHud } from './paint.js';

const OFF = 8; // offset block distance
const MIS = { x: -3, y: -2 }; // how far the ink outline is out of register
const ORANGE = hex(PALETTE.accent);
const MARGIN = 64;

/** Offset block colour: orange behind the main (gold) action, ink behind the rest. */
const blockFor = (fill) => (fill === PALETTE.button ? ORANGE : INK);

function printBox(g, x, y, w, h, fill, { block = blockFor(fill), off = OFF, pressed = false, flat = false } = {}) {
  const p = pressed ? off - 2 : 0;
  if (!flat) g.fillStyle(block, 1).fillRect(x + off, y + off, w, h);
  g.fillStyle(hex(fill), 1).fillRect(x + p, y + p, w, h);
  g.lineStyle(3, INK, 1).strokeRect(x + p + MIS.x, y + p + MIS.y, w, h);
  return p;
}

/** A grain overlay exactly the size of a rect (no mask needed: riso shapes are square). */
function grain(scene, x, y, w, h) {
  return scene.add.tileSprite(x, y, w, h, grainTexture(scene)).setOrigin(0);
}

export const riso = {
  id: 2,
  name: 'Risograph print',
  fontKey: 'b',
  pickerAlign: 'left',
  disabledAlpha: 0.45,

  textStyle: classic.textStyle,

  drawButton(g, { w, h, fill, pressed, disabled }) {
    g.clear();
    const p = printBox(g, -w / 2, -h / 2, w, h, fill, { pressed, flat: disabled });
    return { dx: p, dy: p };
  },

  buttonDecor(scene, { w, h }) {
    const t = grain(scene, -w / 2, -h / 2, w, h);
    return { objects: [t], press: (dx, dy) => t.setPosition(-w / 2 + dx, -h / 2 + dy) };
  },

  drawChip(scene, g, { x, y, w, h, fill, on, kind }, keep) {
    if (on) {
      // Selected: printed solid in ink with white type, an orange block and a white tick
      // stamp. Shape, fill and badge all change, not colour alone.
      printBox(g, x, y, w, h, PALETTE.text, { block: ORANGE });
      const badge = keep(scene.add.graphics().setDepth(2));
      const bx = x + w - 6;
      const by = y + 6;
      badge.fillStyle(hex(PALETTE.white), 1).fillRect(bx - UI_CHECK_R, by - UI_CHECK_R, UI_CHECK_R * 2, UI_CHECK_R * 2);
      badge.lineStyle(3, INK, 1).strokeRect(bx - UI_CHECK_R, by - UI_CHECK_R, UI_CHECK_R * 2, UI_CHECK_R * 2);
      checkMark(badge, bx, by, UI_CHECK_R, INK, 5);
      return { labelAngle: 0, labelColor: PALETTE.white };
    }
    printBox(g, x, y, w, h, fill, { block: kind === 'add' ? ORANGE : INK, off: kind === 'add' ? OFF : 5 });
    keep(grain(scene, x, y, w, h).setDepth(g.depth));
    return { labelAngle: 0 };
  },

  drawBubble(g, { bw, bh, bottom, tail }) {
    const x = -bw / 2;
    const y = bottom - bh;
    g.fillStyle(INK, 1).fillRect(x + OFF, y + OFF, bw, bh);
    g.fillStyle(hex(PALETTE.white), 1).fillRect(x, y, bw, bh);
    // Square-cut tail, off to one side.
    g.fillStyle(hex(PALETTE.white), 1).fillTriangle(-30, bottom - 2, 4, bottom - 2, -30, bottom + tail);
    g.lineStyle(3, INK, 1);
    g.strokeRect(x + MIS.x, y + MIS.y, bw, bh);
    g.lineBetween(-30 + MIS.x, bottom + MIS.y, -30 + MIS.x, bottom + tail + MIS.y);
    g.lineBetween(4 + MIS.x, bottom + MIS.y, -30 + MIS.x, bottom + tail + MIS.y);
  },

  makeToast(scene, message, textStyle) {
    const t = scene.add
      .text(0, 0, message, textStyle(34, { align: 'left', wordWrap: { width: GAME_WIDTH - 200 } }))
      .setOrigin(0.5);
    const w = t.width + 64;
    const h = t.height + 44;
    const g = scene.add.graphics();
    printBox(g, -w / 2, -h / 2, w, h, PALETTE.white, { block: ORANGE, off: 10 });
    const gr = grain(scene, -w / 2, -h / 2, w, h);
    return scene.add.container(GAME_WIDTH / 2, GAME_HEIGHT * 0.5, [g, gr, t]).setDepth(1000);
  },

  drawMute(g, { h, muted, pressed }) {
    g.clear();
    const s = h * 2;
    const p = printBox(g, -h, -h, s, s - 4, muted ? PALETTE.bgDeep : PALETTE.white, { block: INK, off: 7, pressed });
    speaker(g, -12 + p, -2 + p, muted, INK, 5);
  },

  hudBar(scene, g, { timeText, scoreText }) {
    spreadHud(timeText, scoreText);
    g.fillStyle(hex(PALETTE.bgDeep), 0.92);
    g.fillRect(0, 0, GAME_WIDTH, HUD_HEIGHT);
    // A double rule, out of register: orange under, ink over.
    g.fillStyle(ORANGE, 1).fillRect(0, HUD_HEIGHT - 9, GAME_WIDTH, 7);
    g.fillStyle(INK, 1).fillRect(0, HUD_HEIGHT - 5, GAME_WIDTH, 3);
    scene.add.tileSprite(0, 0, GAME_WIDTH, HUD_HEIGHT - 9, grainTexture(scene)).setOrigin(0).setDepth(g.depth);
  },

  buildResults(scene, ctx) {
    const y0 = GAME_HEIGHT * 0.62;
    const bx = MARGIN + ctx.buttonW / 2;
    return buildResultsFromSpec(scene, ctx, {
      title: { x: MARGIN, y: GAME_HEIGHT * 0.19, origin: [0, 0.5] },
      score: { x: MARGIN - 6, y: GAME_HEIGHT * 0.31, origin: [0, 0.5] },
      name: { x: MARGIN, y: GAME_HEIGHT * 0.45, origin: [0, 0.5], align: 'left' },
      again: { x: bx, y: y0 },
      home: { x: bx, y: y0 + ctx.buttonH + 40 },
      decorate(sc, g, { scoreText }) {
        const b = textBox(scoreText);
        const y = b.cy + b.h / 2 + 14;
        g.fillStyle(ORANGE, 1).fillRect(MARGIN, y, GAME_WIDTH - MARGIN * 2, 10);
        g.fillStyle(INK, 1).fillRect(MARGIN - 3, y + 5, GAME_WIDTH - MARGIN * 2, 3);
      },
    });
  },
};
