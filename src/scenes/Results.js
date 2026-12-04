import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  RESULTS_TAP_GUARD_MS,
  UI_SCORE_FONT,
  UI_RESULTS_BUTTON_W,
  UI_RESULTS_BUTTON_H,
} from '../config.js';
import { PALETTE } from '../palette.js';
import { addBackground, addButton, textStyle } from '../ui.js';
import { RANDOM } from '../data/roster.js';
import { boopsLabel, createTapGuard } from '../logic/ui-screens.js';
import { theme } from '../theme/index.js';

// Results: data { dogName, score, selection }. Buttons ignore taps for the first
// RESULTS_TAP_GUARD_MS (scene time) and fade in over that time.
export class Results extends Phaser.Scene {
  constructor() {
    super('Results');
  }

  create(data = {}) {
    const score = Number.isFinite(data.score) ? data.score : 0;
    const dogName = typeof data.dogName === 'string' ? data.dogName : '';
    const selection = data.selection ?? RANDOM;

    addBackground(this);
    const cx = GAME_WIDTH / 2;

    // Measure from the game loop, not this.time.now: a scene's clock is only synced while
    // it runs, so in create() it is stale (boot time, or when Results last ran) and the
    // guard would never block. See tests/results-guard.test.js.
    const loopNow = () => this.game.loop.time;
    const guard = createTapGuard(loopNow(), RESULTS_TAP_GUARD_MS);
    const guarded = (fn) => () => {
      if (guard.isOpen(loopNow())) fn();
    };
    const onAgain = guarded(() => this.scene.start('Sprint', { selection }));
    const onHome = guarded(() => this.scene.start('Start'));

    let containers;
    const { style } = theme();
    if (style.buildResults) {
      // Dev-only lo-fi directions lay the screen out their own way (src/theme/).
      containers = style.buildResults(this, {
        addButton, textStyle, boopsLabel, score, dogName, onAgain, onHome,
        buttonW: UI_RESULTS_BUTTON_W, buttonH: UI_RESULTS_BUTTON_H, scoreFont: UI_SCORE_FONT,
      });
    } else {
      this.add.text(cx, GAME_HEIGHT * 0.22, 'Time’s up!', textStyle(52)).setOrigin(0.5);
      this.add.text(cx, GAME_HEIGHT * 0.36, boopsLabel(score), textStyle(UI_SCORE_FONT)).setOrigin(0.5);
      if (dogName) {
        // Plain Phaser Text: a player-chosen name is never treated as markup.
        this.add
          .text(cx, GAME_HEIGHT * 0.46, dogName, textStyle(48, { color: PALETTE.text, align: 'center', wordWrap: { width: GAME_WIDTH - 80 } }))
          .setOrigin(0.5);
      }
      const opts = { w: UI_RESULTS_BUTTON_W, h: UI_RESULTS_BUTTON_H, size: 44 };
      const again = addButton(this, cx, GAME_HEIGHT * 0.62, 'Play again', onAgain, opts);
      const home = addButton(this, cx, GAME_HEIGHT * 0.62 + UI_RESULTS_BUTTON_H + 40, 'Home', onHome, {
        ...opts,
        fill: PALETTE.white,
      });
      containers = [again.container, home.container];
    }

    for (const c of containers) c.setAlpha(0);
    this.tweens.add({ targets: containers, alpha: 1, duration: RESULTS_TAP_GUARD_MS, ease: 'Linear' });

    this.scene.bringToTop('Hud');
  }
}
