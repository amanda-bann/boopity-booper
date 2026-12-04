// Small shared UI helpers. All text is drawn with Phaser Text (plain text, never markup).
// The look (button shapes, text style, toast) comes from the active theme: src/theme/.
// With no dev flag that is style 0, the original look, drawn exactly as before.
import { PALETTE } from './palette.js';
import { GAME_WIDTH, GAME_HEIGHT } from './config.js';
import { theme } from './theme/index.js';
import { hashString } from './theme/shapes.js';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const textStyle = (size, extra = {}) => {
  const { style, font } = theme();
  return style.textStyle(size, extra, font);
};

/** Game px per CSS px (for the 44 CSS px minimums). */
export const cssToGame = (scene) => scene?.scale?.displayScale?.x || 1;

export function addBackground(scene) {
  return scene.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bg-tile').setOrigin(0).setDepth(-100);
}

/**
 * A button: Graphics for the look (drawn by the active theme), a Zone for the hit area.
 * Returns { container, zone, setEnabled, setLabel }.
 */
export function addButton(scene, x, y, label, onTap, { w = 320, h = 100, fill = PALETTE.button, size = 38 } = {}) {
  const { style } = theme();
  const seed = hashString(`${label}|${w}|${h}`); // stable per button: same outline every frame
  const g = scene.add.graphics();
  const decor = style.buttonDecor?.(scene, { w, h, fill, seed });
  const text = scene.add.text(0, 0, label, textStyle(size, { align: 'center' })).setOrigin(0.5);
  let enabled = true;
  let pressed = false;
  let phase = 0;
  const draw = (down = false) => {
    pressed = down;
    const off = style.drawButton(g, { w, h, fill, pressed: down, disabled: !enabled, seed, phase });
    const dx = typeof off === 'object' ? off.dx : 0;
    const dy = typeof off === 'object' ? off.dy : off;
    text.x = dx;
    text.y = dy;
    decor?.press?.(dx, dy);
  };
  draw();
  const container = scene.add.container(x, y, [g, ...(decor?.objects ?? []), text]);
  if (style.buttonAngle) container.setAngle(style.buttonAngle(seed));
  // Optional hand-drawn "boil" (the outline redraws between a few fixed variants). Off under reduced motion.
  if (style.boilMs && !prefersReducedMotion() && scene.time?.addEvent) {
    const ev = scene.time.addEvent({
      delay: style.boilMs,
      loop: true,
      callback: () => {
        phase = (phase + 1) % (style.boilPhases || 3);
        draw(pressed);
      },
    });
    container.once?.('destroy', () => ev.remove());
  }
  // Hit area never below 46 CSS px, however small the canvas is scaled (iPhone SE ≈ 0.43 CSS px per game px).
  const minHit = 46 * cssToGame(scene);
  const zone = scene.add
    .zone(x, y, Math.max(w, minHit), Math.max(h + 6, minHit))
    .setInteractive({ useHandCursor: true });
  zone.on('pointerdown', () => enabled && draw(true));
  zone.on('pointerout', () => draw(false));
  zone.on('pointerup', (pointer, lx, ly, event) => {
    draw(false);
    if (enabled) onTap(pointer, event);
  });
  return {
    container,
    zone,
    text,
    setEnabled(on) {
      enabled = on;
      container.setAlpha(on ? 1 : style.disabledAlpha ?? 0.45);
      if (style.id !== 0) draw(false); // lo-fi styles drop their shadow when disabled
      return this;
    },
    setLabel(t) {
      text.setText(t);
      return this;
    },
    destroy() {
      container.destroy();
      zone.destroy();
    },
  };
}

/** A short message in the middle of the screen. */
export function toast(scene, message, ms = 5000) {
  const { style } = theme();
  const t = style.makeToast
    ? style.makeToast(scene, message, textStyle)
    : scene.add
        .text(GAME_WIDTH / 2, GAME_HEIGHT * 0.5, message, textStyle(34, {
          backgroundColor: PALETTE.white,
          padding: { x: 28, y: 20 },
          align: 'center',
          wordWrap: { width: GAME_WIDTH - 140 },
        }))
        .setOrigin(0.5)
        .setDepth(1000);
  // Stays for `ms` (5 s by default) or until the next tap, whichever comes first.
  const hide = () => {
    scene.input?.off('pointerdown', hide);
    if (!t.active) return;
    scene.tweens.killTweensOf(t);
    scene.tweens.add({ targets: t, alpha: 0, duration: 200, onComplete: () => t.destroy() });
  };
  scene.time.delayedCall(250, () => scene.input?.once('pointerdown', hide));
  scene.tweens.add({ targets: t, alpha: 0, delay: ms, duration: 300, onComplete: () => t.destroy() });
  return t;
}

export const storage = {
  get(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* private mode: ignore */
    }
  },
};
