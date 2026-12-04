// Small shared UI helpers. All text is drawn with Phaser Text (plain text, never markup).
import { PALETTE, FONT, hex } from './palette.js';
import { GAME_WIDTH, GAME_HEIGHT } from './config.js';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const textStyle = (size, extra = {}) => ({
  fontFamily: FONT,
  fontSize: `${size}px`,
  color: PALETTE.text,
  fontStyle: 'bold',
  ...extra,
});

/** Game px per CSS px (for the 44 CSS px minimums). */
export const cssToGame = (scene) => scene?.scale?.displayScale?.x || 1;

export function addBackground(scene) {
  return scene.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bg-tile').setOrigin(0).setDepth(-100);
}

/**
 * A rounded button: Graphics for the look, a Zone for the hit area.
 * Returns { container, zone, setEnabled, setLabel }.
 */
export function addButton(scene, x, y, label, onTap, { w = 320, h = 100, fill = PALETTE.button, size = 38 } = {}) {
  const g = scene.add.graphics();
  const draw = (pressed = false) => {
    g.clear();
    g.fillStyle(hex(PALETTE.text), 1);
    g.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, Math.min(28, h / 2));
    g.fillStyle(hex(fill), 1);
    g.fillRoundedRect(-w / 2, -h / 2 + (pressed ? 6 : 0), w, h, Math.min(28, h / 2));
    g.lineStyle(4, hex(PALETTE.text), 1);
    g.strokeRoundedRect(-w / 2, -h / 2 + (pressed ? 6 : 0), w, h, Math.min(28, h / 2));
  };
  draw();
  const text = scene.add.text(0, 0, label, textStyle(size, { align: 'center' })).setOrigin(0.5);
  const container = scene.add.container(x, y, [g, text]);
  // Hit area never below 46 CSS px, however small the canvas is scaled (iPhone SE ≈ 0.43 CSS px per game px).
  const minHit = 46 * cssToGame(scene);
  const zone = scene.add
    .zone(x, y, Math.max(w, minHit), Math.max(h + 6, minHit))
    .setInteractive({ useHandCursor: true });
  let enabled = true;
  zone.on('pointerdown', () => enabled && (draw(true), (text.y = 6)));
  zone.on('pointerout', () => (draw(false), (text.y = 0)));
  zone.on('pointerup', (pointer, lx, ly, event) => {
    draw(false);
    text.y = 0;
    if (enabled) onTap(pointer, event);
  });
  return {
    container,
    zone,
    text,
    setEnabled(on) {
      enabled = on;
      container.setAlpha(on ? 1 : 0.45);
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
  const t = scene.add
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
