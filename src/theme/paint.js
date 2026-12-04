// Phaser drawing helpers shared by the lo-fi styles (ink, riso, sticker). Dev-flag only.
import { PALETTE, hex } from '../palette.js';
import { GAME_WIDTH } from '../config.js';
import { grainDots, place } from './shapes.js';

export const INK = hex(PALETTE.text);

/** Fill a point outline (already placed in the Graphics' space). */
export function fillShape(g, pts, color, alpha = 1) {
  g.fillStyle(color, alpha);
  g.fillPoints(pts, true, true);
}

/** Stroke a point outline. */
export function strokeShape(g, pts, width, color = INK, alpha = 1) {
  g.lineStyle(width, color, alpha);
  g.strokePoints(pts, true, true);
}

/** Shift a shape by (dx, dy). */
export const shift = (pts, dx, dy) => pts.map((p) => ({ x: p.x + dx, y: p.y + dy }));

/**
 * A small, cached speckle tile (riso grain / paper tooth). Generated once per game,
 * 96×96 px, seeded so it is the same every run.
 */
export function grainTexture(scene, key = 'ui-grain', color = PALETTE.text, alpha = 0.16) {
  if (scene.textures.exists(key)) return key;
  const size = 96;
  const tex = scene.textures.createCanvas(key, size, size);
  if (!tex) return key;
  const ctx = tex.getContext();
  const n = hex(color);
  ctx.fillStyle = `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  for (const d of grainDots(size, 260, 7, 1.3)) {
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  tex.refresh();
  return key;
}

/** A check mark, drawn as one stroke, centred on (cx, cy). */
export function checkMark(g, cx, cy, r, color, width = 5) {
  g.lineStyle(width, color, 1);
  g.beginPath();
  g.moveTo(cx - r * 0.45, cy);
  g.lineTo(cx - r * 0.1, cy + r * 0.38);
  g.lineTo(cx + r * 0.5, cy - r * 0.35);
  g.strokePath();
}

/** A loose hand-drawn squiggle line from x0 to x1 at y (seeded, so it stays still). */
export function squiggle(g, x0, x1, y, { amp = 5, wave = 34, width = 4, color = INK, seed = 1 } = {}) {
  const pts = [];
  const n = Math.max(2, Math.round((x1 - x0) / 8));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push({ x: x0 + (x1 - x0) * t, y: y + Math.sin(t * ((x1 - x0) / wave) * Math.PI + seed) * amp });
  }
  g.lineStyle(width, color, 1);
  g.strokePoints(pts, false, false);
}

/**
 * Shared Results builder: a title, the score, the dog's name and two buttons, laid out
 * from a spec so each style only says where things go and what sits behind them.
 * Returns the button containers (Results fades them in behind its tap guard).
 */
export function buildResultsFromSpec(scene, ctx, spec) {
  const { addButton, textStyle, score, dogName, boopsLabel, onAgain, onHome, buttonW, buttonH, scoreFont } = ctx;
  const deco = scene.add.graphics();
  const title = scene.add
    .text(spec.title.x, spec.title.y, 'Time’s up!', textStyle(52, spec.title.style ?? {}))
    .setOrigin(...(spec.title.origin ?? [0.5, 0.5]))
    .setAngle(spec.title.angle ?? 0);
  const scoreText = scene.add
    .text(spec.score.x, spec.score.y, boopsLabel(score), textStyle(spec.score.size ?? scoreFont))
    .setOrigin(...(spec.score.origin ?? [0.5, 0.5]))
    .setAngle(spec.score.angle ?? 0);
  let nameText = null;
  if (dogName) {
    // Plain Phaser Text: a player-chosen name is never treated as markup.
    nameText = scene.add
      .text(spec.name.x, spec.name.y, dogName, textStyle(48, { align: spec.name.align ?? 'center', wordWrap: { width: GAME_WIDTH - 120 } }))
      .setOrigin(...(spec.name.origin ?? [0.5, 0.5]))
      .setAngle(spec.name.angle ?? 0);
  }
  spec.decorate?.(scene, deco, { title, scoreText, nameText });
  deco.setDepth(-1);
  const opts = { w: buttonW, h: buttonH, size: 44 };
  const again = addButton(scene, spec.again.x, spec.again.y, 'Play again', onAgain, opts);
  const home = addButton(scene, spec.home.x, spec.home.y, 'Home', onHome, { ...opts, fill: PALETTE.white });
  return [again.container, home.container];
}

/** Bounds of a Text in its own (unrotated) frame, centred on its position. */
export function textBox(t, padX = 0, padY = 0) {
  const w = t.width + padX * 2;
  const h = t.height + padY * 2;
  const cx = t.x + (0.5 - t.originX) * t.width;
  const cy = t.y + (0.5 - t.originY) * t.height;
  return { cx, cy, w, h };
}

export { place };
export { spreadHud } from './hudSpread.js';
