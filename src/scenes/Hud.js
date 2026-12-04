import Phaser from 'phaser';
import { GAME_WIDTH, STORAGE_MUTED, UI_MUTE_SIZE, UI_MUTE_MARGIN, UI_MIN_TAP_CSS } from '../config.js';
import { theme } from '../theme/index.js';
import { storage, cssToGame } from '../ui.js';
import { minTapGamePx } from '../logic/ui-layout.js';
import { parseMuted, serializeMuted } from '../logic/ui-screens.js';

// Hud: always running, always on top. Holds the mute toggle (top-right).
// Other scenes call this.scene.get('Hud').isOver(pointer) to ignore taps on it.
export class Hud extends Phaser.Scene {
  constructor() {
    super('Hud');
    this.bounds = null;
  }

  create() {
    const s = UI_MUTE_SIZE;
    const x = GAME_WIDTH - UI_MUTE_MARGIN - s;
    const y = UI_MUTE_MARGIN;
    // Hit area: the design size, or bigger so it is never under UI_MIN_TAP_CSS on a small phone.
    const hit = minTapGamePx(s, cssToGame(this), UI_MIN_TAP_CSS);
    this.bounds = new Phaser.Geom.Rectangle(x + s / 2 - hit / 2, y + s / 2 - hit / 2, hit, hit);

    this.muted = parseMuted(storage.get(STORAGE_MUTED));
    this.sound.mute = this.muted;

    this.icon = this.add.graphics({ x: x + s / 2, y: y + s / 2 });
    this.pressed = false;
    this.draw();

    const b = this.bounds;
    const zone = this.add.zone(b.x, b.y, b.width, b.height).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', (pointer, lx, ly, event) => {
      event.stopPropagation();
      this.pressed = true;
      this.draw();
    });
    zone.on('pointerout', () => {
      this.pressed = false;
      this.draw();
    });
    zone.on('pointerup', (pointer, lx, ly, event) => {
      event.stopPropagation();
      if (!this.pressed) return;
      this.pressed = false;
      this.setMuted(!this.muted);
    });
    this.scene.bringToTop();
  }

  /** True when the pointer is on the mute button (game px). */
  isOver(pointer) {
    return !!this.bounds && !!pointer && this.bounds.contains(pointer.x, pointer.y);
  }

  setMuted(muted) {
    this.muted = muted;
    this.sound.mute = muted;
    storage.set(STORAGE_MUTED, serializeMuted(muted));
    this.draw();
  }

  // Speaker icon, with sound waves or a cross, drawn by the active theme around (0, 0).
  draw() {
    theme().style.drawMute(this.icon, { h: UI_MUTE_SIZE / 2, muted: this.muted, pressed: this.pressed });
  }
}
