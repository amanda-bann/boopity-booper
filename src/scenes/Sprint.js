import Phaser from 'phaser';
import { addFireflies } from '../fx/fireflies.js';
import { softenDog } from '../dev/warmLook.js';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  ROUND_SECONDS,
  START_SPEED,
  END_SPEED,
  PHOTO_SWAP_DELAY_MS,
  SNEEZE_PAUSE_MS,
  SPRINT_SWAP_EVERY,
  DIRECTION_NUDGE_DEG,
  MAX_FRAME_DELTA_MS,
  MAX_MOVE_DELTA_MS,
  HUD_HEIGHT,
  PLAY_INSET,
  DOG_MAX_W,
  DOG_MAX_H,
  MIN_HITBOX_PX,
  MIN_HITBOX_MOUSE_PX,
  MOUSE_HITBOX_SCALE,
  SQUASH,
  TILT_DEG,
  SNEEZE_SHAKE_DEG,
  MUSIC_VOLUME,
  SNEEZE_EVERY_MIN,
  SNEEZE_EVERY_MAX,
  STREAK_CAP,
  MUSIC_MAX_RATE,
  MIN_AXIS_ANGLE_DEG,
  HUD_MUTE_RESERVE,
  HUD_TEXT_SIZE,
} from '../config.js';
import { addBackground, addButton, textStyle, cssToGame } from '../ui.js';
import { PALETTE, hex } from '../palette.js';
import { theme } from '../theme/index.js';
import { isBoop, isMousePointer, noseCentre } from '../logic/hitbox.js';
import { speedAt, speedFraction } from '../logic/speed.js';
import { RoundState, sneezeSpacing } from '../logic/round.js';
import { chooseDog, nextPhotoIndex, RANDOM } from '../data/roster.js';
import { BoopFx } from '../fx/BoopFx.js';
import {
  fitScale,
  worstCaseHalfExtents,
  playBounds,
  clampToBounds,
  stepBounce,
  randomDirection,
  nudgeDirection,
  avoidAxes,
  musicRate,
  placeForNose,
  frameSteps,
} from '../fx/motion.js';

// Dev only: ?sneeze makes every boop a sneeze, to check the sneeze sound and effect.
const DEV_ALWAYS_SNEEZE = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('sneeze');

const DOG_DEPTH = 10;
const HUD_DEPTH = 100;
const PAUSE_DEPTH = 300; // the pause screen, above everything in this scene
const PAUSE_SIZE = 68; // the pause sticker (its tap area never goes under 46 CSS px)
const PAUSE_X = 20 + PAUSE_SIZE / 2;
// Slightly smaller HUD text than Chill's, so pause + Time + Boops fit beside the mute button.
const SPRINT_HUD_TEXT = HUD_TEXT_SIZE - 6;

// Sprint: a 30-second round. Boop the moving dog's nose as many times as you can.
// Data in: { selection }. Data out to Results: { dogName, score, selection }.
export class Sprint extends Phaser.Scene {
  constructor() {
    super('Sprint');
  }

  init(data) {
    this.selection = data?.selection;
  }

  create() {
    this.round = null; // scene instances are reused between rounds
    this.roster = this.registry.get('roster') || [];
    this.randomDogs = !this.selection || this.selection === RANDOM;
    this.dog = chooseDog(this.roster, this.selection);
    if (!this.dog || !this.dog.photos?.length) {
      this.scene.start('Start');
      return;
    }

    this.round = new RoundState({ roundSeconds: ROUND_SECONDS, streakCap: STREAK_CAP });
    this.sneezes = DEV_ALWAYS_SNEEZE
      ? sneezeSpacing({ min: 1, max: 1 })
      : sneezeSpacing({ min: SNEEZE_EVERY_MIN, max: SNEEZE_EVERY_MAX });
    this.freezeMs = 0;
    this.swapTimer = null;
    this.boopsSinceSwap = 0;
    this.leaving = false;
    this.pausedByHide = false;
    this.userPaused = false; // the pause button (Amanda, Dec 6: a way out before time's up)
    this.pauseLayer = null;
    this.lastRate = 1;

    addBackground(this, { screen: 'sprint' });
    addFireflies(this);
    this.buildHud();

    // Dog: a transparent cut-out, origin at the centre, no frame.
    this.photoIndex = Math.floor(Math.random() * this.dog.photos.length);
    this.sprite = softenDog(this.add.image(GAME_WIDTH / 2, 0, this.photo.key).setDepth(DOG_DEPTH));
    this.fitDog();
    const b = this.bounds;
    this.sprite.setPosition((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2);
    this.dir = randomDirection(MIN_AXIS_ANGLE_DEG);

    this.fx = new BoopFx(this);

    // Dev only: ?hitbox shows the nose hitbox and tallies near-miss taps (src/dev/hitDebug.js).
    this.hitDebug = null;
    if (import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('hitbox')) {
      import('../dev/hitDebug.js').then(({ attachHitDebug }) => {
        if (this.round && !this.leaving) this.hitDebug = attachHitDebug(this, { minHitboxCss: MIN_HITBOX_PX, cssToGame, mouseScale: MOUSE_HITBOX_SCALE, minHitboxMouseCss: MIN_HITBOX_MOUSE_PX });
      });
    }

    this.input.on('pointerdown', this.onTap, this);

    this.onHidden = () => this.pauseRound();
    this.onVisible = () => this.resumeRound();
    this.game.events.on('hidden', this.onHidden);
    this.game.events.on('visible', this.onVisible);

    this.music = null;
    if (this.cache.audio.exists('music')) {
      try {
        this.music = this.sound.add('music', { loop: true, volume: MUSIC_VOLUME });
        this.music.play();
      } catch {
        this.music = null;
      }
    }

    this.events.once('shutdown', this.cleanup, this);
  }

  get photo() {
    return this.dog.photos[this.photoIndex];
  }

  buildHud() {
    const g = this.add.graphics().setDepth(HUD_DEPTH);
    const y = (HUD_HEIGHT - 6) / 2;
    // Pause sticker, top left: freezes the round and offers Keep playing / Home.
    this.pauseBtn = addButton(this, PAUSE_X, y, '', () => this.openPause(), { w: PAUSE_SIZE, h: PAUSE_SIZE, size: 10, fill: PALETTE.white });
    this.pauseBtn.container.setDepth(HUD_DEPTH + 2);
    const bars = this.add.graphics();
    bars.fillStyle(hex(PALETTE.text), 1);
    bars.fillRoundedRect?.(-13, -16, 9, 32, 3);
    bars.fillRoundedRect?.(4, -16, 9, 32, 3);
    this.pauseBtn.container.add?.(bars);
    this.timeText = this.add
      .text(PAUSE_X + PAUSE_SIZE / 2 + 28, y, '', textStyle(SPRINT_HUD_TEXT))
      .setOrigin(0, 0.5)
      .setDepth(HUD_DEPTH + 1);
    // The score sits in the middle of the space left of the mute button reserve.
    this.scoreText = this.add
      .text((GAME_WIDTH - HUD_MUTE_RESERVE) / 2 + 60, y, '', textStyle(SPRINT_HUD_TEXT))
      .setOrigin(0.5)
      .setDepth(HUD_DEPTH + 1);
    // Two stickers behind the time and score (src/theme/sticker.js).
    theme().style.hudBar(this, g, { timeText: this.timeText, scoreText: this.scoreText, font: theme().font, gap: 46 });
    this.shownSeconds = -1;
    this.shownScore = -1;
    this.updateHud();
  }

  updateHud() {
    const s = this.round.displaySeconds;
    if (s !== this.shownSeconds) {
      this.shownSeconds = s;
      this.timeText.setText(`Time ${s}`);
    }
    if (this.round.score !== this.shownScore) {
      this.shownScore = this.round.score;
      this.scoreText.setText(`Boops ${this.round.score}`);
    }
  }

  /** Fit the current photo inside DOG_MAX_W×DOG_MAX_H and recompute the bounds from its size. */
  fitDog() {
    const s = this.sprite;
    const scale = fitScale(s.width, s.height, DOG_MAX_W, DOG_MAX_H);
    BoopFx.setBaseScale(s, scale);
    s.setScale(scale);
    const { hw, hh } = worstCaseHalfExtents(s.width * scale, s.height * scale, {
      squash: SQUASH,
      maxTiltDeg: Math.max(TILT_DEG, SNEEZE_SHAKE_DEG),
    });
    this.bounds = playBounds({ width: GAME_WIDTH, height: GAME_HEIGHT, top: HUD_HEIGHT, inset: PLAY_INSET, hw, hh });
  }

  update(_time, delta) {
    if (!this.round || this.leaving || this.userPaused) return;
    const { timerMs, moveMs } = frameSteps(delta, MAX_FRAME_DELTA_MS, MAX_MOVE_DELTA_MS);
    const ended = this.round.tick(timerMs / 1000);
    this.updateHud();
    if (ended) {
      this.endRound();
      return;
    }

    const elapsed = this.round.elapsed;
    if (this.music) {
      const rate = musicRate(speedFraction(elapsed, ROUND_SECONDS), MUSIC_MAX_RATE);
      if (Math.abs(rate - this.lastRate) > 0.01) {
        this.lastRate = rate;
        this.music.setRate(rate);
      }
    }

    // Hit-stop freezes movement only; the timer above keeps running.
    if (this.freezeMs > 0) {
      this.freezeMs -= moveMs;
      this.hitDebug?.update();
      return;
    }
    const speed = speedAt(elapsed, ROUND_SECONDS, START_SPEED, END_SPEED) * GAME_WIDTH;
    const s = this.sprite;
    const next = stepBounce(s.x, s.y, this.dir.dx, this.dir.dy, (speed * moveMs) / 1000, this.bounds);
    s.setPosition(next.x, next.y);
    this.dir = avoidAxes(next.dx, next.dy, MIN_AXIS_ANGLE_DEG);
    this.hitDebug?.update();
  }

  onTap(pointer) {
    if (!this.round || this.round.ended || this.leaving || this.userPaused) return;
    if (this.scene.get('Hud')?.isOver?.(pointer)) return;
    if (this.pauseBtn?.zone?.getBounds?.().contains(pointer.x, pointer.y)) return; // the pause button, not a miss
    const point = { x: pointer.x, y: pointer.y };
    const mouse = isMousePointer(pointer);
    const hit = isBoop(point, this.sprite, this.photo.nose, {
      minHitboxCss: MIN_HITBOX_PX,
      cssToGame: cssToGame(this),
      mouse,
      mouseScale: MOUSE_HITBOX_SCALE,
      minHitboxMouseCss: MIN_HITBOX_MOUSE_PX,
    });
    this.hitDebug?.tap(point, hit, mouse);
    if (!hit) {
      this.round.miss();
      this.fx.miss(point);
      return;
    }
    const level = this.round.boop();
    if (level === null) return;
    this.updateHud();
    const sneeze = this.sneezes.boop();
    const { hitStopMs } = this.fx.play(this.sprite, point, level, { sneeze });
    this.freezeMs = Math.max(this.freezeMs, hitStopMs);
    this.dir = nudgeDirection(this.dir.dx, this.dir.dy, DIRECTION_NUDGE_DEG, MIN_AXIS_ANGLE_DEG);
    // Every few boops are rewarded with a new photo (Random: a random pet). On a sneeze it waits
    // for the achoo pause, so the dog that sneezed finishes its sneeze.
    this.boopsSinceSwap += 1;
    if (this.boopsSinceSwap >= SPRINT_SWAP_EVERY && !this.swapTimer && (this.randomDogs || this.dog.photos.length > 1)) {
      this.boopsSinceSwap = 0;
      this.swapTimer = this.time.delayedCall(sneeze ? SNEEZE_PAUSE_MS : PHOTO_SWAP_DELAY_MS, () => this.swapPhoto());
    }
  }

  /** Switch to another photo (Random: of a random pet), keeping the nose where it was drawn. */
  swapPhoto() {
    this.swapTimer = null;
    if (this.round.ended || this.leaving) return;
    const s = this.sprite;
    const oldNose = noseCentre(s, this.photo.nose);
    let next = this.randomDogs ? chooseDog(this.roster, RANDOM) : this.dog;
    if (next === this.dog && next.photos.length < 2) {
      // Same pet with only one photo would be the same picture: a swap should show something new.
      const others = this.roster.filter((d) => d !== this.dog);
      if (others.length) next = chooseDog(others, RANDOM);
    }
    if (next && next !== this.dog) {
      this.dog = next;
      this.photoIndex = Math.floor(Math.random() * next.photos.length);
    } else {
      this.photoIndex = nextPhotoIndex(this.dog.photos.length, this.photoIndex);
    }
    s.setTexture(this.photo.key);
    // Refit: the squish/tilt pose keeps running on top of the new base scale (BoopFx reads it).
    const sx = s.scaleX / (s.getData('baseScale') || 1);
    const sy = s.scaleY / (s.getData('baseScale') || 1);
    this.fitDog();
    const base = s.getData('baseScale');
    s.setScale(base * sx, base * sy);
    const at = placeForNose(oldNose.x, oldNose.y, this.photo.nose, s.width, s.height, base);
    const c = clampToBounds(at.x, at.y, this.bounds);
    s.setPosition(c.x, c.y);
  }

  pauseRound() {
    if (!this.round || this.round.ended || this.leaving || this.pausedByHide) return;
    this.pausedByHide = true;
    this.music?.pause();
    this.scene.pause();
  }

  resumeRound() {
    if (!this.pausedByHide) return;
    this.pausedByHide = false;
    this.scene.resume();
    if (!this.userPaused) this.music?.resume();
  }

  /** The pause button: freeze the round (timer, dog, effects, music) and show Keep playing / Home. */
  openPause() {
    if (!this.round || this.round.ended || this.leaving || this.userPaused) return;
    this.userPaused = true;
    this.music?.pause();
    this.tweens.pauseAll();
    this.time.paused = true;
    this.swapTimer?.paused !== undefined && (this.swapTimer.paused = true);

    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT * 0.45;
    const dim = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, hex(PALETTE.text), 0.35).setOrigin(0).setDepth(PAUSE_DEPTH);
    dim.setInteractive(); // swallows taps so nothing underneath reacts
    const title = this.add.text(cx, cy - 170, 'Paused', textStyle(64)).setOrigin(0.5).setDepth(PAUSE_DEPTH + 2).setAngle(-2);
    const card = this.add.graphics().setDepth(PAUSE_DEPTH + 1);
    theme().style.drawPanel?.(card, { cx, cy: cy - 170, w: title.width + 70, h: title.height + 24, angle: -2 });
    const opts = { w: 420, h: 104, size: 40 };
    const keep = addButton(this, cx, cy, 'Keep playing', () => this.closePause(), { ...opts, fill: PALETTE.button });
    const home = addButton(this, cx, cy + 140, 'Home', () => this.goHome(), { ...opts, fill: PALETTE.white });
    // The tap zones must sit above the dim layer too, or the dim (interactive, to swallow taps) gets them first.
    for (const b of [keep, home]) (b.container.setDepth(PAUSE_DEPTH + 2), b.zone.setDepth(PAUSE_DEPTH + 3));
    this.pauseLayer = [dim, title, card, keep.container, keep.zone, home.container, home.zone];
  }

  closePause() {
    if (!this.userPaused || this.leaving) return;
    this.pauseLayer?.forEach((o) => o.destroy());
    this.pauseLayer = null;
    this.userPaused = false;
    this.time.paused = false;
    this.tweens.resumeAll();
    if (!this.pausedByHide) this.music?.resume();
  }

  /** Leave the round early: straight back to the menu, no score screen. */
  goHome() {
    if (this.leaving) return;
    this.leaving = true;
    this.time.paused = false;
    this.tweens.resumeAll();
    this.scene.start('Start');
  }

  endRound() {
    if (this.leaving) return;
    this.leaving = true;
    // Random: several pets played, so the score screen names none (like Chill's).
    this.scene.start('Results', { dogName: this.randomDogs ? '' : this.dog.name, score: this.round.score, selection: this.selection });
  }

  cleanup() {
    this.input.off('pointerdown', this.onTap, this);
    this.game.events.off('hidden', this.onHidden);
    this.game.events.off('visible', this.onVisible);
    this.swapTimer?.remove?.(false);
    this.swapTimer = null;
    if (this.music) {
      this.music.stop();
      this.music.destroy();
      this.music = null;
    }
    // Game objects, tweens and emitters are torn down by Phaser with the scene.
    this.fx = null;
  }
}
