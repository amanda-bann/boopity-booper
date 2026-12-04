// Style 0, "Classic": the current look, moved here unchanged. It is the default, and the
// only style a production build ever uses. Every drawing call matches what src/ui.js,
// Start, Hud and Sprint did before src/theme/ existed.
import { PALETTE, FONT, hex } from '../palette.js';
import { GAME_WIDTH, HUD_HEIGHT, UI_CHECK_R } from '../config.js';
import { spreadHud } from './hudSpread.js';

/** CSS font-family list for a font candidate (src/theme/fonts.js), falling back to the current font. */
export const fontStack = (font) => (font ? `"${font.family}", ${FONT}` : FONT);

/** Map a Phaser fontStyle to what the font really has (no faux bold). */
export function fontWeightFor(font, fontStyle = 'bold') {
  if (!font) return fontStyle;
  return fontStyle === 'bold' ? font.bold : fontStyle;
}

export const classic = {
  id: 0,
  name: 'Classic (current)',
  fontKey: null,
  pickerAlign: 'center',

  textStyle(size, extra = {}, font = null) {
    const style = {
      fontFamily: font ? fontStack(font) : FONT,
      fontSize: `${size}px`,
      color: PALETTE.text,
      fontStyle: 'bold',
      ...extra,
    };
    if (font) style.fontStyle = fontWeightFor(font, style.fontStyle);
    return style;
  },

  /** Rounded slab with a dark drop. Returns how far the label moves down. */
  drawButton(g, { w, h, fill, pressed }) {
    const r = Math.min(28, h / 2);
    g.clear();
    g.fillStyle(hex(PALETTE.text), 1);
    g.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, r);
    g.fillStyle(hex(fill), 1);
    g.fillRoundedRect(-w / 2, -h / 2 + (pressed ? 6 : 0), w, h, r);
    g.lineStyle(4, hex(PALETTE.text), 1);
    g.strokeRoundedRect(-w / 2, -h / 2 + (pressed ? 6 : 0), w, h, r);
    return pressed ? 6 : 0;
  },

  disabledAlpha: 0.45,

  drawChip(scene, g, { x, y, w, h, fill, on }, keep) {
    const ink = hex(PALETTE.text);
    const r = Math.min(28, h / 2);
    g.fillStyle(hex(fill), 1).fillRoundedRect(x, y, w, h, r);
    // Selected: colour plus a thick dark outline and a check badge (not colour alone).
    g.lineStyle(on ? 10 : 4, ink, 1).strokeRoundedRect(x, y, w, h, r);
    if (on) {
      const cx = x + w - 8;
      const cy = y + 8;
      const badge = keep(scene.add.graphics().setDepth(2));
      badge.fillStyle(ink, 1).fillCircle(cx, cy, UI_CHECK_R);
      badge.lineStyle(5, hex(PALETTE.white), 1);
      badge.beginPath();
      badge.moveTo(cx - UI_CHECK_R * 0.45, cy);
      badge.lineTo(cx - UI_CHECK_R * 0.1, cy + UI_CHECK_R * 0.38);
      badge.lineTo(cx + UI_CHECK_R * 0.5, cy - UI_CHECK_R * 0.35);
      badge.strokePath();
    }
    return { labelAngle: 0, labelColor: PALETTE.text };
  },

  drawBubble(g, { bw, bh, bottom, tail }) {
    const ink = hex(PALETTE.text);
    g.fillStyle(hex(PALETTE.white), 1).fillRoundedRect(-bw / 2, bottom - bh, bw, bh, 24);
    g.lineStyle(4, ink, 1).strokeRoundedRect(-bw / 2, bottom - bh, bw, bh, 24);
    g.fillStyle(hex(PALETTE.white), 1).fillTriangle(-14, bottom - 2, 14, bottom - 2, 0, bottom + tail);
    g.lineStyle(4, ink, 1);
    g.lineBetween(-14, bottom, 0, bottom + tail);
    g.lineBetween(14, bottom, 0, bottom + tail);
  },

  /** Speaker icon, with sound waves or a cross. Drawn around (0, 0). */
  drawMute(g, { h, muted, pressed }) {
    const ink = hex(PALETTE.text);
    const dy = pressed ? 4 : 0;
    g.clear();
    g.fillStyle(ink, 1).fillRoundedRect(-h, -h + 4, h * 2, h * 2 - 4, 26);
    g.fillStyle(hex(muted ? PALETTE.bgDeep : PALETTE.white), 1).fillRoundedRect(-h, -h + dy, h * 2, h * 2 - 4, 26);
    g.lineStyle(4, ink, 1).strokeRoundedRect(-h, -h + dy, h * 2, h * 2 - 4, 26);
    speaker(g, -12, -2 + dy, muted, ink);
  },

  /** Sprint's top bar behind the time and score. */
  hudBar(scene, g, { timeText, scoreText, font } = {}) {
    // Only with a ?font candidate (wider than Trebuchet); with no flag nothing moves.
    if (font && timeText && scoreText) spreadHud(timeText, scoreText);
    g.fillStyle(hex(PALETTE.bgDeep), 0.92);
    g.fillRect(0, 0, GAME_WIDTH, HUD_HEIGHT);
    g.fillStyle(hex(PALETTE.text), 1);
    g.fillRect(0, HUD_HEIGHT - 6, GAME_WIDTH, 6);
  },
};

/** The speaker glyph shared by every style (cx, cy = the cone's middle). */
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
