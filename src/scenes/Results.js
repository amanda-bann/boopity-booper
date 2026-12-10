import Phaser from 'phaser';
import { addFireflies } from '../fx/fireflies.js';
import {
  RESULTS_TAP_GUARD_MS,
  UI_SCORE_FONT,
  UI_RESULTS_BUTTON_W,
  UI_RESULTS_BUTTON_H,
  UI_CHILL_RESULTS_TITLE,
} from '../config.js';
import { addBackground, addButton, textStyle } from '../ui.js';
import { RANDOM } from '../data/roster.js';
import { boopsLabel, createTapGuard, resultsBackground } from '../logic/ui-screens.js';
import { theme } from '../theme/index.js';

// Results: data { dogName, score, selection, mode }. mode 'chill' changes the title and
// "Play again" replays Chill. Buttons ignore taps for the first RESULTS_TAP_GUARD_MS (scene time) and fade in over that time.
export class Results extends Phaser.Scene {
  constructor() {
    super('Results');
  }

  create(data = {}) {
    const score = Number.isFinite(data.score) ? data.score : 0;
    const dogName = typeof data.dogName === 'string' ? data.dogName : '';
    const selection = data.selection ?? RANDOM;
    const chill = data.mode === 'chill';

    addBackground(this, { screen: resultsBackground(data.mode) }); // "All done!" keeps Chill's clouds
    addFireflies(this);

    // Measure from the game loop, not this.time.now: a scene's clock is only synced while
    // it runs, so in create() it is stale (boot time, or when Results last ran) and the
    // guard would never block. See tests/results-guard.test.js.
    const loopNow = () => this.game.loop.time;
    const guard = createTapGuard(loopNow(), RESULTS_TAP_GUARD_MS);
    const guarded = (fn) => () => {
      if (guard.isOpen(loopNow())) fn();
    };
    const onAgain = guarded(() => this.scene.start(chill ? 'Chill' : 'Sprint', { selection }));
    const onHome = guarded(() => this.scene.start('Start'));

    // The sticker look lays the screen out: tilted title, score and name stickers (src/theme/).
    const containers = theme().style.buildResults(this, {
      addButton, textStyle, boopsLabel, score, dogName, onAgain, onHome,
      titleText: chill ? UI_CHILL_RESULTS_TITLE : undefined,
      buttonW: UI_RESULTS_BUTTON_W, buttonH: UI_RESULTS_BUTTON_H, scoreFont: UI_SCORE_FONT,
    });

    for (const c of containers) c.setAlpha(0);
    this.tweens.add({ targets: containers, alpha: 1, duration: RESULTS_TAP_GUARD_MS, ease: 'Linear' });

    this.scene.bringToTop('Hud');
  }
}
