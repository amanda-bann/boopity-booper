import Phaser from 'phaser';
import builtIn from '../data/dogs.json';
import { validateDogs } from '../data/validate.js';
import { refreshRoster } from '../byod/runtime.js';
import { GAME_WIDTH, GAME_HEIGHT, MUSIC_SRC } from '../config.js';
import { PALETTE, hex } from '../palette.js';
import { addBackground, textStyle } from '../ui.js';
import { DEV_TITLE } from '../dev/warmLook.js';

// Preload: validate dogs.json, load every valid photo plus UI and audio, add the
// player's saved dogs from IndexedDB, then start the Hud and the Start screen.
export class Preload extends Phaser.Scene {
  constructor() {
    super('Preload');
  }
  preload() {
    addBackground(this, { screen: 'loading' });
    const barW = 440;
    const x = (GAME_WIDTH - barW) / 2;
    const y = GAME_HEIGHT / 2;
    this.add.text(GAME_WIDTH / 2, y - 70, 'Fetching the pets…', textStyle(36)).setOrigin(0.5);
    const frame = this.add.graphics().lineStyle(4, hex(PALETTE.text)).strokeRoundedRect(x, y, barW, 36, 18);
    const bar = this.add.graphics();
    this.load.on('progress', (p) => {
      bar.clear().fillStyle(hex(PALETTE.button)).fillRoundedRect(x + 4, y + 4, Math.max(28, (barW - 8) * p), 28, 14);
    });
    this.load.once('complete', () => frame.destroy());

    this.load.setPath(import.meta.env.BASE_URL);
    const { dogs, problems } = validateDogs(builtIn.dogs);
    if (problems.length) console.warn('dogs.json problems (skipped):\n' + problems.join('\n'));
    for (const d of dogs) for (const p of d.photos) this.load.image(p.key, p.src);
    // Dev only: ?title=1..5 shows one of the title options (public/assets/ui/title-options/, gitignored).
    // ?cream=0..3 also swaps in the title with the matching edge (title-options/, see src/dev/warmLook.js).
    const titleOpt = import.meta.env.DEV && (new URLSearchParams(location.search).get('title') || DEV_TITLE);
    this.load.image('logo', titleOpt ? `assets/ui/title-options/${titleOpt}.png` : 'assets/ui/logo.png');
    this.load.audio('boop', 'assets/audio/boop.wav');
    this.load.audio('sneeze', 'assets/audio/sneeze.wav');
    if (MUSIC_SRC) this.load.audio('music', MUSIC_SRC);
    this.load.on('loaderror', (file) => console.warn(`Could not load ${file.key} (${file.src})`));
  }
  async create() {
    await refreshRoster(this);
    this.scene.launch('Hud');
    // Dev only: open the game with ?nosemark to record built-in nose positions (task 6.2).
    // ?nosemark=tek-2,snorri-3 marks just those photos; bare ?nosemark marks them all.
    const params = new URLSearchParams(location.search);
    if (import.meta.env.DEV && params.has('nosemark')) {
      const { startDevMarking } = await import('./NoseMark.js');
      const keys = (params.get('nosemark') ?? '').split(',').map((k) => k.trim()).filter(Boolean);
      startDevMarking(this.game, keys);
      return;
    }
    this.scene.start('Start');
  }
}
