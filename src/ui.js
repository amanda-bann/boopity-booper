// Small shared UI helpers. All text is drawn with Phaser Text (plain text, never markup).
// The look (button shapes, text style, toast) comes from src/theme/: die-cut stickers, Nunito.
import { PALETTE } from './palette.js';
import { GAME_WIDTH, GAME_HEIGHT, UI_INFO_TOAST_MS } from './config.js';
import { theme } from './theme/index.js';
import { hashString } from './theme/shapes.js';
import { BG_PAINT, screenBgKey } from './art/background.js';
import { textBox } from './theme/paint.js';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const textStyle = (size, extra = {}) => {
  const { style, font } = theme();
  return style.textStyle(size, extra, font);
};

/** Game px per CSS px (for the 44 CSS px minimums). */
export const cssToGame = (scene) => scene?.scale?.displayScale?.x || 1;

/** screen: 'chill' | 'start' | 'pet' uses that screen's own painting if it's on and loaded. */
export function addBackground(scene, { screen = null } = {}) {
  const own = screen && screenBgKey(screen);
  const key = own && scene.textures.exists(own) ? own : BG_PAINT;
  if (scene.textures.exists(key)) {
    return scene.add.image(0, 0, key).setOrigin(0).setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setDepth(-100);
  }
  return scene.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bg-tile').setOrigin(0).setDepth(-100);
}

/**
 * A button: Graphics for the look (a sticker, from src/theme/), a Zone for the hit area.
 * Returns { container, zone, setEnabled, setLabel }.
 */
export function addButton(scene, x, y, label, onTap, { w = 320, h = 100, fill = PALETTE.button, size = 38 } = {}) {
  const { style } = theme();
  const seed = hashString(`${label}|${w}|${h}`); // stable per button: same outline every frame
  const g = scene.add.graphics();
  const text = scene.add.text(0, 0, label, textStyle(size, { align: 'center' })).setOrigin(0.5);
  let enabled = true;
  const draw = (down = false) => {
    text.y = style.drawButton(g, { w, h, fill, pressed: down, disabled: !enabled, seed });
  };
  draw();
  const container = scene.add.container(x, y, [g, text]);
  container.setAngle(style.buttonAngle(seed)); // a small, stable tilt per button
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
      container.setAlpha(on ? 1 : style.disabledAlpha);
      draw(false); // a disabled sticker drops its shadow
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
export function toast(scene, message, ms = UI_INFO_TOAST_MS) {
  const { style } = theme();
  const t = style.makeToast(scene, message, textStyle);
  // Stays for `ms` (2.5 s by default; errors pass 5 s) or until the next tap, whichever comes first.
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

/**
 * A cream sticker card behind a Text (the "Paused" card), tilted with it. Returns redraw():
 * call it after setText. An empty Text hides the card.
 */
export function addTextCard(scene, text, { angle = 0, padX = 26, padY = 10 } = {}) {
  const g = scene.add.graphics().setDepth(text.depth - 0.5);
  text.setAngle(angle);
  const redraw = () => {
    g.clear();
    if (!text.text) return;
    const { cx, cy, w, h } = textBox(text, padX, padY);
    theme().style.drawPanel?.(g, { cx, cy, w, h, angle });
  };
  redraw();
  return redraw;
}
