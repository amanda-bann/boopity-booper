import Phaser from 'phaser';
import { addFireflies } from '../fx/fireflies.js';
import { softenDog } from '../dev/warmLook.js';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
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
  SNEEZE_EVERY_MIN,
  SNEEZE_EVERY_MAX,
  STREAK_CAP,
  MAX_FRAME_DELTA_MS,
  MAX_MOVE_DELTA_MS,
  HUD_MUTE_RESERVE,
  HUD_TEXT_SIZE,
  CHILL_SPEED_MIN,
  CHILL_SPEED_MAX,
  CHILL_ZOOM_CHANCE,
  CHILL_ZOOM_SPEED,
  CHILL_MOVE_WEIGHTS,
  CHILL_DRIFT_DEG,
  CHILL_BOB_PX,
  CHILL_BOB_HZ,
  CHILL_WAVE_PX,
  CHILL_WAVE_HZ,
  CHILL_BALLOON_DRIFT_DEG,
  CHILL_PEEK_IN_MS,
  CHILL_PEEK_HOLD_MS,
  CHILL_PEEK_OUT_MS,
  CHILL_PEEK_RISE_PX,
  CHILL_EDGE_SHOW,
  CHILL_EDGE_IN_MS,
  CHILL_NOPE_DEG,
  CHILL_NOPE_MS,
  CHILL_MUSIC_SRC,
  CHILL_MUSIC_VOLUME,
} from '../config.js';
import { PALETTE } from '../palette.js';
import { addBackground, addButton, textStyle, cssToGame, prefersReducedMotion } from '../ui.js';
import { drawSticker } from '../theme/sticker.js';
import { roundedRectPoints } from '../theme/shapes.js';
import { isBoop, isMousePointer } from '../logic/hitbox.js';
import { RoundState, sneezeSpacing } from '../logic/round.js';
import { movePlanner, passSpeed, floatStart, floatStep, balloonStart, balloonStep, edgePeek, bobOffset } from '../logic/chill.js';
import { chooseDog, RANDOM } from '../data/roster.js';
import { BoopFx } from '../fx/BoopFx.js';
import { fitScale, worstCaseHalfExtents, playBounds, clampToBounds } from '../fx/motion.js';

const DOG_DEPTH = 10;
const HUD_DEPTH = 100;
const MUSIC_KEY = 'music-chill';
const pill = (w, h) => roundedRectPoints(w, h, Math.min(16, h / 2), { step: 1e9 });

// Chill: no timer. The dog floats by, waves, rises like a balloon, peeks up or peeks in from a
// side (CHILL_MOVE_WEIGHTS). With Random picked, each pass can be a different dog. Boop as long
// as you like; Done goes to Results. Data in: { selection }. Out: { dogName, score, selection, mode }.
export class Chill extends Phaser.Scene {
  constructor() {
    super('Chill');
  }

  init(data) {
    this.selection = data?.selection;
  }

  create() {
    this.round = null;
    this.roster = this.registry.get('roster') || [];
    this.randomDogs = !this.selection || this.selection === RANDOM;
    this.dog = chooseDog(this.roster, this.selection);
    if (!this.dog || !this.dog.photos?.length) {
      this.scene.start('Start');
      return;
    }
    this.reduced = prefersReducedMotion();
    // No timer: the round never ends by itself. RoundState still keeps the score and streak.
    this.round = new RoundState({ roundSeconds: Infinity, streakCap: STREAK_CAP });
    this.sneezes = sneezeSpacing({ min: SNEEZE_EVERY_MIN, max: SNEEZE_EVERY_MAX });
    this.planner = movePlanner({ weights: CHILL_MOVE_WEIGHTS });
    this.holdTimer = null;
    this.freezeMs = 0;
    this.leaving = false;
    this.closed = false; // true once the scene shuts down (a late download must not play)
    this.pausedByHide = false;
    this.move = null; // { kind, p, t, speed } while travelling, or { kind: 'peek' | 'edge', boopable }

    addBackground(this, { screen: 'chill' });
    addFireflies(this, { chill: true });
    this.buildHud();

    this.photoIndex = Math.floor(Math.random() * this.dog.photos.length);
    this.sprite = softenDog(this.add.image(-1000, -1000, this.photo.key).setDepth(DOG_DEPTH));
    this.fx = new BoopFx(this);
    this.nextMove();

    this.input.on('pointerdown', this.onTap, this);
    this.onHidden = () => this.pause();
    this.onVisible = () => this.resume();
    this.game.events.on('hidden', this.onHidden);
    this.game.events.on('visible', this.onVisible);

    this.startMusic();
    this.events.once('shutdown', this.cleanup, this);
  }

  get photo() {
    return this.dog.photos[this.photoIndex];
  }

  // ---- HUD: Done on the left, the boop count in the middle ------------------

  buildHud() {
    const y = (HUD_HEIGHT - 6) / 2;
    this.doneBtn = addButton(this, 110, y, 'Done', () => this.finish(), { w: 160, h: 76, size: HUD_TEXT_SIZE, fill: PALETTE.white });
    this.doneBtn.container.setDepth(HUD_DEPTH);
    this.scoreG = this.add.graphics().setDepth(HUD_DEPTH);
    this.scoreText = this.add
      .text((GAME_WIDTH - HUD_MUTE_RESERVE) / 2 + 100, y, '', textStyle(HUD_TEXT_SIZE))
      .setOrigin(0.5)
      .setAngle(1.6)
      .setDepth(HUD_DEPTH + 1);
    this.shownScore = -1;
    this.updateHud();
  }

  updateHud() {
    if (this.round.score === this.shownScore) return;
    this.shownScore = this.round.score;
    this.scoreText.setText(`Boops ${this.round.score}`);
    const t = this.scoreText;
    drawSticker(this.scoreG.clear(), pill, { cx: t.x, cy: t.y, w: t.width + 36, h: t.height + 12, angle: 1.6, fill: PALETTE.button });
  }

  // ---- Movement -------------------------------------------------------------

  /** Fit the current photo and work out where its centre may go. */
  fitDog() {
    const s = this.sprite;
    const scale = fitScale(s.width, s.height, DOG_MAX_W, DOG_MAX_H);
    BoopFx.setBaseScale(s, scale);
    s.setScale(scale).setAngle(0);
    const { hw, hh } = worstCaseHalfExtents(s.width * scale, s.height * scale, {
      squash: SQUASH,
      maxTiltDeg: Math.max(TILT_DEG, SNEEZE_SHAKE_DEG, CHILL_NOPE_DEG),
    });
    this.hw = hw;
    this.hh = hh;
    // Leave room for the bob and the wave, so the dog never drifts under the HUD.
    this.bounds = playBounds({ width: GAME_WIDTH, height: GAME_HEIGHT, top: HUD_HEIGHT, inset: PLAY_INSET, hw, hh: hh + Math.max(CHILL_BOB_PX, CHILL_WAVE_PX) });
  }

  nextMove() {
    if (this.leaving) return;
    // A new dog each pass when Random is picked, otherwise another photo of the same dog.
    if (this.randomDogs && this.move) this.dog = chooseDog(this.roster, RANDOM);
    this.photoIndex = Math.floor(Math.random() * this.dog.photos.length);
    this.sprite.setTexture(this.photo.key);
    this.fitDog();
    this.tweens.killTweensOf(this.sprite);
    this.holdTimer?.remove(false);
    this.holdTimer = null;
    this.sprite.setAlpha(1);

    const kind = this.planner.next();
    if (kind === 'peek') return this.peek();
    if (kind === 'edge') return this.edgePeek();
    const speed = passSpeed({ min: CHILL_SPEED_MIN, max: CHILL_SPEED_MAX, zoomChance: CHILL_ZOOM_CHANCE, zoom: CHILL_ZOOM_SPEED });
    const p =
      kind === 'balloon'
        ? balloonStart({ bounds: this.bounds, hh: this.hh, height: GAME_HEIGHT, driftDeg: CHILL_BALLOON_DRIFT_DEG })
        : floatStart({ bounds: this.bounds, hw: this.hw, width: GAME_WIDTH, driftDeg: CHILL_DRIFT_DEG });
    this.move = { kind, p, t: 0, speed };
    this.sprite.setPosition(p.x, p.y);
  }

  /** Side peek: slide in from an edge, have a look, slide back out. */
  edgePeek() {
    const noseDx = (this.photo.nose.x - 0.5) * this.sprite.displayWidth;
    const e = edgePeek({ bounds: this.bounds, hw: this.hw, width: GAME_WIDTH, show: CHILL_EDGE_SHOW, noseDx });
    this.move = { kind: 'edge', boopable: false };
    this.sprite.setPosition(e.fromX, e.y);
    this.tweens.add({
      targets: this.sprite,
      x: e.inX,
      duration: CHILL_EDGE_IN_MS,
      ease: this.reduced ? 'Linear' : 'Back.Out',
      onUpdate: () => {
        if (Math.abs(this.sprite.x - e.fromX) > this.hw * 0.5) this.move.boopable = true;
      },
      onComplete: () => {
        this.move.boopable = true;
        this.holdTimer = this.time.delayedCall(CHILL_PEEK_HOLD_MS, () => {
          this.move.boopable = false;
          this.tweens.add({ targets: this.sprite, x: e.fromX, duration: CHILL_EDGE_IN_MS * 0.8, ease: 'Quad.In', onComplete: () => this.time.delayedCall(200, () => this.nextMove()) });
        });
      },
    });
  }

  /** Peekaboo: rise and fade in somewhere, wait CHILL_PEEK_HOLD_MS (boops don't extend it), then sink away. */
  peek() {
    const b = this.bounds;
    const at = clampToBounds(Phaser.Math.Between(b.minX, b.maxX), Phaser.Math.Between(b.minY, b.maxY), b);
    this.move = { kind: 'peek', boopable: false };
    const rise = this.reduced ? 0 : CHILL_PEEK_RISE_PX;
    this.sprite.setPosition(at.x, at.y + rise).setAlpha(0);
    this.tweens.add({
      targets: this.sprite,
      y: at.y,
      alpha: 1,
      duration: CHILL_PEEK_IN_MS,
      ease: this.reduced ? 'Linear' : 'Back.Out',
      onUpdate: () => {
        if (this.sprite.alpha > 0.4) this.move.boopable = true;
      },
      onComplete: () => {
        this.move.boopable = true;
        this.holdTimer = this.time.delayedCall(CHILL_PEEK_HOLD_MS, () => this.peekOut());
      },
    });
  }

  peekOut() {
    if (this.leaving || this.move?.kind !== 'peek') return;
    this.move.boopable = false;
    this.tweens.add({
      targets: this.sprite,
      y: this.sprite.y + (this.reduced ? 0 : CHILL_PEEK_RISE_PX),
      alpha: 0,
      duration: CHILL_PEEK_OUT_MS,
      ease: 'Quad.In',
      onComplete: () => this.time.delayedCall(250, () => this.nextMove()),
    });
  }

  update(_time, delta) {
    if (!this.round || this.leaving) return;
    const m = this.move;
    if (!m || (m.kind !== 'float' && m.kind !== 'wave' && m.kind !== 'balloon')) return;
    const moveMs = Math.min(delta, MAX_FRAME_DELTA_MS, MAX_MOVE_DELTA_MS);
    if (this.freezeMs > 0) {
      this.freezeMs -= moveMs;
      return;
    }
    m.t += moveMs / 1000;
    const dist = (m.speed * GAME_WIDTH * moveMs) / 1000;
    if (m.kind === 'balloon') {
      m.p = balloonStep(m.p, dist, { bounds: this.bounds, hh: this.hh });
      this.sprite.setPosition(m.p.x, m.p.y);
    } else {
      m.p = floatStep(m.p, dist, { bounds: this.bounds, hw: this.hw, width: GAME_WIDTH });
      const [amp, hz] = m.kind === 'wave' ? [CHILL_WAVE_PX, CHILL_WAVE_HZ] : [CHILL_BOB_PX, CHILL_BOB_HZ];
      const bob = this.reduced ? 0 : bobOffset(m.t, amp, hz);
      this.sprite.setPosition(m.p.x, m.p.y + bob);
    }
    if (m.p.done) this.nextMove();
  }

  // ---- Taps -----------------------------------------------------------------

  onTap(pointer) {
    if (!this.round || this.leaving) return;
    if (this.scene.get('Hud')?.isOver?.(pointer)) return;
    if (this.doneBtn.zone.getBounds().contains(pointer.x, pointer.y)) return;
    if ((this.move?.kind === 'peek' || this.move?.kind === 'edge') && !this.move.boopable) return;
    const point = { x: pointer.x, y: pointer.y };
    const mouse = isMousePointer(pointer);
    const hit = isBoop(point, this.sprite, this.photo.nose, {
      minHitboxCss: MIN_HITBOX_PX,
      cssToGame: cssToGame(this),
      mouse,
      mouseScale: MOUSE_HITBOX_SCALE,
      minHitboxMouseCss: MIN_HITBOX_MOUSE_PX,
    });
    if (!hit) {
      this.round.miss();
      this.fx.nope(this.sprite, { deg: CHILL_NOPE_DEG, ms: CHILL_NOPE_MS });
      return;
    }
    const level = this.round.boop();
    this.updateHud();
    const { hitStopMs } = this.fx.play(this.sprite, point, level, { sneeze: this.sneezes.boop() });
    this.freezeMs = Math.max(this.freezeMs, hitStopMs);
  }

  // ---- Music, pause, finish -------------------------------------------------

  startMusic() {
    this.music = null;
    const play = () => {
      // Not sys.isActive(): that's false during create(), which silenced every Chill visit after
      // the first (the music was already downloaded, so play() ran inside create; Dec 9).
      if (this.leaving || this.closed || this.pausedByHide || !this.cache.audio.exists(MUSIC_KEY)) return;
      try {
        this.music = this.sound.add(MUSIC_KEY, { loop: true, volume: CHILL_MUSIC_VOLUME });
        this.music.play();
      } catch {
        this.music = null;
      }
    };
    if (this.cache.audio.exists(MUSIC_KEY)) return play();
    // Not part of the first load: fetched the first time someone plays Chill.
    this.load.setPath(import.meta.env.BASE_URL);
    this.load.audio(MUSIC_KEY, CHILL_MUSIC_SRC);
    this.load.once('complete', play);
    this.load.once('loaderror', (file) => console.warn(`Could not load ${file.key} (${file.src})`));
    this.load.start();
  }

  pause() {
    if (!this.round || this.leaving || this.pausedByHide) return;
    this.pausedByHide = true;
    this.music?.pause();
    this.scene.pause();
  }

  resume() {
    if (!this.pausedByHide) return;
    this.pausedByHide = false;
    this.scene.resume();
    if (this.music) this.music.resume();
    else this.startMusic(); // the music finished loading while the page was hidden: start it now
  }

  finish() {
    if (this.leaving) return;
    this.leaving = true;
    this.scene.start('Results', { dogName: this.randomDogs ? '' : this.dog.name, score: this.round.score, selection: this.selection, mode: 'chill' });
  }

  cleanup() {
    this.closed = true;
    this.input.off('pointerdown', this.onTap, this);
    this.game.events.off('hidden', this.onHidden);
    this.game.events.off('visible', this.onVisible);
    this.holdTimer?.remove(false);
    this.holdTimer = null;
    this.load.off('complete');
    if (this.music) {
      this.music.stop();
      this.music.destroy();
      this.music = null;
    }
    this.fx = null;
  }
}
