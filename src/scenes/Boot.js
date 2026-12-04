import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { PALETTE, hex } from '../palette.js';
import { makeBackgroundTexture } from '../art/background.js';
import { initTheme } from '../theme/index.js';

// Boot: make the generated textures the loading screen needs, then hand over to Preload.
export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  create() {
    // Dev only: ?ui= / ?font= load a UI direction and font first (src/theme/). With no flag
    // initTheme() returns null and Boot carries on synchronously, exactly as before.
    const pending = initTheme();
    if (pending) pending.then(() => this.boot());
    else this.boot();
  }
  boot() {
    makeBackgroundTexture(this); // 'bg-tile'
    const g = this.add.graphics();
    g.fillStyle(hex(PALETTE.white), 1).fillRoundedRect(0, 0, 8, 8, 2);
    g.generateTexture('px', 8, 8);
    g.destroy();
    this.scene.start('Preload');
  }
}
export { GAME_WIDTH, GAME_HEIGHT };
