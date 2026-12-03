import Phaser from 'phaser';
import builtIn from '../data/dogs.json';
import { validateDogs } from '../data/validate.js';
import { refreshRoster } from '../byod/runtime.js';
import { GAME_WIDTH, GAME_HEIGHT, MUSIC_SRC } from '../config.js';
import { PALETTE, hex } from '../palette.js';
import { addBackground, textStyle } from '../ui.js';

// Preload: validate dogs.json, load every valid photo plus UI and audio, add the
// player's saved dogs from IndexedDB, then start the Hud and the Start screen.
export class Preload extends Phaser.Scene {
  constructor() {
    super('Preload');
  }
  preload() {
    addBackground(this);
    const barW = 440;
    const x = (GAME_WIDTH - barW) / 2;
    const y = GAME_HEIGHT / 2;
    this.add.text(GAME_WIDTH / 2, y - 70, 'Fetching the dogs…', textStyle(36)).setOrigin(0.5);
    const frame = this.add.graphics().lineStyle(4, hex(PALETTE.plum)).strokeRoundedRect(x, y, barW, 36, 18);
    const bar = this.add.graphics();
    this.load.on('progress', (p) => {
      bar.clear().fillStyle(hex(PALETTE.gold)).fillRoundedRect(x + 4, y + 4, Math.max(28, (barW - 8) * p), 28, 14);
    });
    this.load.once('complete', () => frame.destroy());

    this.load.setPath(import.meta.env.BASE_URL);
    const { dogs, problems } = validateDogs(builtIn.dogs);
    if (problems.length) console.warn('dogs.json problems (skipped):\n' + problems.join('\n'));
    for (const d of dogs) for (const p of d.photos) this.load.image(p.key, p.src);
    this.load.image('logo', 'assets/ui/logo.png');
    this.load.audio('boop', 'assets/audio/boop.wav');
    this.load.audio('sneeze', 'assets/audio/sneeze.wav');
    if (MUSIC_SRC) this.load.audio('music', MUSIC_SRC);
    this.load.on('loaderror', (file) => console.warn(`Could not load ${file.key} (${file.src})`));
  }
  async create() {
    await refreshRoster(this);
    this.scene.launch('Hud');
    // Dev only: open the game with ?nosemark to record built-in nose positions (task 6.2).
    if (import.meta.env.DEV && new URLSearchParams(location.search).has('nosemark')) {
      const { startDevMarking } = await import('./NoseMark.js');
      startDevMarking(this.game);
      return;
    }
    this.scene.start('Start');
  }
}
