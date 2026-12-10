import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from './config.js';
import { Boot } from './scenes/Boot.js';
import { Preload } from './scenes/Preload.js';
import { Start } from './scenes/Start.js';
import { Sprint } from './scenes/Sprint.js';
import { Results } from './scenes/Results.js';
import { Chill } from './scenes/Chill.js';
import { PhotoCrop } from './scenes/PhotoCrop.js';
import { NoseMark } from './scenes/NoseMark.js';
// In the live build this import becomes ./scenes/LampOff.js (Lamp = null): see vite.config.js.
import { Lamp } from './scenes/Lamp.js';
import { Hud } from './scenes/Hud.js';
import { useMediaAudioSession } from './audioSession.js';
import { wakeAudioOnTap } from './audioWake.js';
import { watchTurnMessage } from './turnMessage.js';
import { FRAME, applyFrame } from './dev/colourLook.js';

// Scene order matters: Hud is last so it draws (and gets input) above every other scene.
// Shown in the console so Amanda can confirm which build a device is running (checklist M-23).
console.info(`Boopity Booper build ${__BUILD_ID__}`);

applyFrame();
useMediaAudioSession();
watchTurnMessage();

export const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  // Same colour as the page, so the HTML "Loading…" line stays readable until Boot removes it.
  // Every scene draws its own full-screen background on top.
  backgroundColor: FRAME.bg,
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
  scene: [Boot, Preload, Start, Sprint, Chill, Results, PhotoCrop, NoseMark, Lamp, Hud].filter(Boolean),
});

// iPhone: sound stopped after switching apps until a reload (Dec 10); the next tap brings it back.
wakeAudioOnTap(game);

// Dev only: lets the console and test scripts inspect the running game. Stripped from production builds.
if (import.meta.env.DEV) window.__game = game;
