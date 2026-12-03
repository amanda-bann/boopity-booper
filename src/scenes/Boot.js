import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { PALETTE, hex } from '../palette.js';
import { makeBackgroundTexture } from '../art/background.js';

// Boot: make the generated textures the loading screen needs, then hand over to Preload.
export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  create() {
    makeBackgroundTexture(this); // 'bg-tile'
    const g = this.add.graphics();
    g.fillStyle(hex(PALETTE.white), 1).fillRoundedRect(0, 0, 8, 8, 2);
    g.generateTexture('px', 8, 8);
    g.destroy();
    this.scene.start('Preload');
  }
}
export { GAME_WIDTH, GAME_HEIGHT };
