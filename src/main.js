import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from './config.js';
import { PALETTE } from './palette.js';
import { Boot } from './scenes/Boot.js';
import { Preload } from './scenes/Preload.js';
import { Start } from './scenes/Start.js';
import { Sprint } from './scenes/Sprint.js';
import { Results } from './scenes/Results.js';
import { PhotoCrop } from './scenes/PhotoCrop.js';
import { NoseMark } from './scenes/NoseMark.js';
import { Hud } from './scenes/Hud.js';
import { useMediaAudioSession } from './audioSession.js';

// Scene order matters: Hud is last so it draws (and gets input) above every other scene.
// Shown in the console so Amanda can confirm which build a device is running (checklist M-23).
console.info(`Boopity Booper build ${__BUILD_ID__}`);

useMediaAudioSession();

export const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: PALETTE.bg,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  dom: { createContainer: true },
  disableContextMenu: true,
  banner: false,
  input: { activePointers: 3 },
  scene: [Boot, Preload, Start, Sprint, Results, PhotoCrop, NoseMark, Hud],
});

// Dev only: lets the console and test scripts inspect the running game. Stripped from production builds.
if (import.meta.env.DEV) window.__game = game;
