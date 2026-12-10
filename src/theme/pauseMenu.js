// The pause sticker and the Paused / Keep playing / Home screen, shared by Sprint and Lamp.
// Drawing only: each scene keeps its own state (timers, music, tweens) in its onKeep / onHome.
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { addButton, textStyle } from '../ui.js';
import { PALETTE, hex } from '../palette.js';
import { theme } from './index.js';

export const PAUSE_DEPTH = 300; // the pause screen, above everything in the scene
export const PAUSE_SIZE = 68; // the pause sticker (its tap area never goes under 46 CSS px)
export const PAUSE_X = 20 + PAUSE_SIZE / 2;

/** The white pause sticker with two bars. Returns the addButton result ({ container, zone, ... }). */
export function addPauseButton(scene, { x = PAUSE_X, y, depth, onTap }) {
  const btn = addButton(scene, x, y, '', onTap, { w: PAUSE_SIZE, h: PAUSE_SIZE, size: 10, fill: PALETTE.white });
  btn.container.setDepth(depth);
  const bars = scene.add.graphics();
  bars.fillStyle(hex(PALETTE.text), 1);
  bars.fillRoundedRect?.(-13, -16, 9, 32, 3);
  bars.fillRoundedRect?.(4, -16, 9, 32, 3);
  btn.container.add?.(bars);
  return btn;
}

/**
 * The dim layer (swallows taps), the Paused card, Keep playing and Home, from `depth` up.
 * Returns { destroy(), objects } where objects[0] is the dim layer.
 */
export function openPauseMenu(scene, { depth = PAUSE_DEPTH, onKeep, onHome }) {
  const cx = GAME_WIDTH / 2;
  const cy = GAME_HEIGHT * 0.45;
  const dim = scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, hex(PALETTE.text), 0.35).setOrigin(0).setDepth(depth);
  dim.setInteractive(); // swallows taps so nothing underneath reacts
  const title = scene.add.text(cx, cy - 170, 'Paused', textStyle(64)).setOrigin(0.5).setDepth(depth + 2).setAngle(-2);
  const card = scene.add.graphics().setDepth(depth + 1);
  theme().style.drawPanel?.(card, { cx, cy: cy - 170, w: title.width + 70, h: title.height + 24, angle: -2 });
  const opts = { w: 420, h: 104, size: 40 };
  const keep = addButton(scene, cx, cy, 'Keep playing', onKeep, { ...opts, fill: PALETTE.button });
  const home = addButton(scene, cx, cy + 140, 'Home', onHome, { ...opts, fill: PALETTE.white });
  // The tap zones must sit above the dim layer too, or the dim (interactive, to swallow taps) gets them first.
  for (const b of [keep, home]) (b.container.setDepth(depth + 2), b.zone.setDepth(depth + 3));
  const objects = [dim, title, card, keep.container, keep.zone, home.container, home.zone];
  return { objects, destroy: () => objects.forEach((o) => o.destroy()) };
}
