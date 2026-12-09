import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, SCREEN_BGS } from '../config.js';
import { PALETTE, hex } from '../palette.js';
import { makeBackgroundTexture, BG_PAINT, screenBgKey } from '../art/background.js';
import { loadUiFont } from '../theme/index.js';
import { loadTaglineFont } from '../theme/tagline.js';

// Boot: make the generated textures the loading screen needs, then hand over to Preload.
export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  preload() {
    // Amanda's painted background (npm run backgrounds). If it fails to load, the green wash shows.
    // Dev only: ?bg=wash shows the old wash; ?bg=<name> tries bg-<name>.jpg in place of the
    // sunset (start, Sprint, results); ?bgcrop=top|centre|bottom compares crops (npm run backgrounds -- compare).
    const params = new URLSearchParams(location.search);
    const tryBg = import.meta.env.DEV && params.get('bg');
    if (tryBg === 'wash') return;
    const main = tryBg && /^[a-z0-9-]+$/.test(tryBg) ? `bg-${tryBg}` : 'bg-1';
    const crop = import.meta.env.DEV && params.get('bgcrop');
    const src = crop ? `assets/ui/bg-compare/${main}-${crop}.jpg` : `assets/ui/${main}.jpg`;
    this.load.setPath(import.meta.env.BASE_URL);
    this.load.image(BG_PAINT, src);
    for (const [screen, painted] of Object.entries(SCREEN_BGS)) {
      const devName = import.meta.env.DEV && params.get(`${screen}bg`);
      const name = devName && /^[a-z0-9-]+$/.test(devName) ? devName : painted;
      if (name) this.load.image(screenBgKey(screen), crop ? `assets/ui/bg-compare/bg-${name}-${crop}.jpg` : `assets/ui/bg-${name}.jpg`);
    }
    this.load.on('loaderror', (file) => console.warn(`Could not load ${file.key} (${file.src})`));
  }
  create() {
    // Load the UI font (Nunito) before any text is drawn. It always resolves, within 3 s at
    // most; if the font fails, text falls back to the system stack.
    Promise.all([loadUiFont(import.meta.env.BASE_URL), loadTaglineFont(import.meta.env.BASE_URL)]).then(() => this.boot());
  }
  boot() {
    document.getElementById('boot-msg')?.remove(); // the HTML "Loading…" line; Preload's bar takes over
    makeBackgroundTexture(this); // 'bg-tile'
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1).fillRoundedRect(0, 0, 8, 8, 2);
    g.generateTexture('px', 8, 8);
    g.destroy();
    this.scene.start('Preload');
  }
}
export { GAME_WIDTH, GAME_HEIGHT };
