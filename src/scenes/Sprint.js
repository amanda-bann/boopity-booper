import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  ROUND_SECONDS,
  START_SPEED,
  END_SPEED,
  PHOTO_SWAP_CHANCE,
  PHOTO_SWAP_DELAY_MS,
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
import { addBackground, textStyle, cssToGame } from '../ui.js';
import { theme } from '../theme/index.js';
import { isBoop, isMousePointer, noseCentre } from '../logic/hitbox.js';
import { speedAt, speedFraction } from '../logic/speed.js';
import { RoundState, sneezeSpacing } from '../logic/round.js';
import { chooseDog, nextPhotoIndex } from '../data/roster.js';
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
    this.dog = chooseDog(this.registry.get('roster') || [], this.selection);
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
    this.leaving = false;
    this.pausedByHide = false;
    this.lastRate = 1;

    addBackground(this);
    this.buildHud();

    // Dog: a transparent cut-out, origin at the centre, no frame.
    this.photoIndex = Math.floor(Math.random() * this.dog.photos.length);
    this.sprite = this.add.image(GAME_WIDTH / 2, 0, this.photo.key).setDepth(DOG_DEPTH);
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
    this.timeText = this.add
      .text(36, y, '', textStyle(HUD_TEXT_SIZE))
      .setOrigin(0, 0.5)
      .setDepth(HUD_DEPTH + 1);
    // The score sits in the middle of the space left of the mute button reserve.
    this.scoreText = this.add
      .text((GAME_WIDTH - HUD_MUTE_RESERVE) / 2 + 60, y, '', textStyle(HUD_TEXT_SIZE))
      .setOrigin(0.5)
      .setDepth(HUD_DEPTH + 1);
    // Two stickers behind the time and score (src/theme/sticker.js).
    theme().style.hudBar(this, g, { timeText: this.timeText, scoreText: this.scoreText, font: theme().font });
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
    if (!this.round || this.leaving) return;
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
    if (!this.round || this.round.ended || this.leaving) return;
    if (this.scene.get('Hud')?.isOver?.(pointer)) return;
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
    if (this.dog.photos.length > 1 && !this.swapTimer && Math.random() < PHOTO_SWAP_CHANCE) {
      this.swapTimer = this.time.delayedCall(PHOTO_SWAP_DELAY_MS, () => this.swapPhoto());
    }
  }

  /** Switch to another photo of the same dog, keeping the nose where it was drawn. */
  swapPhoto() {
    this.swapTimer = null;
    if (this.round.ended || this.leaving) return;
    const s = this.sprite;
    const oldNose = noseCentre(s, this.photo.nose);
    this.photoIndex = nextPhotoIndex(this.dog.photos.length, this.photoIndex);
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
    this.music?.resume();
  }

  endRound() {
    if (this.leaving) return;
    this.leaving = true;
    this.scene.start('Results', { dogName: this.dog.name, score: this.round.score, selection: this.selection });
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
