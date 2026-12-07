// All boop feedback in one place. Used by Sprint and by NoseMark's "Try it" mode.
//
//   const fx = new BoopFx(scene);
//   const { hitStopMs } = fx.play(sprite, { x, y }, streakLevel, { sneeze });
//   fx.miss({ x, y });
//
// The sprite's resting scale is read from sprite.getData('baseScale') (call
// BoopFx.setBaseScale(sprite, s) whenever you fit or refit it). If it is missing, the
// scale the sprite had the first time it was booped is used. The resting angle is 0.
//
// No Phaser import: only the scene's own APIs are used, so tests can pass a fake scene.
import {
  SQUASH,
  SQUASH_IN_MS,
  SPRING_BACK_MS,
  TILT_DEG,
  HIT_STOP_MS,
  HAPTIC_MS,
  WORD_POP_MS,
  SNEEZE_SHAKE_DEG,
  SNEEZE_SHAKE_CYCLES,
  SNEEZE_SHAKE_MS,
  SNEEZE_PAUSE_MS,
  SNEEZE_WORD_SIZE,
  SNEEZE_WORD_Y,
  SNEEZE_WORD_MS,
  SNEEZE_WORD_SHAKE_DEG,
  SNEEZE_BURST_MULT,
  GAME_WIDTH,
  GAME_HEIGHT,
  SPRING_EASE_PARAMS,
  PARTICLE_LIFESPAN_MS,
  PARTICLE_SPEED_MIN,
  PARTICLE_SPEED_MAX,
  WORD_POOL_SIZE,
  WORD_RISE_PX,
  WORD_SIZE,
  MISS_RING_MS,
  MISS_RING_RADIUS,
  MISS_PUFF_COUNT,
} from '../config.js';
import { PALETTE, hex } from '../palette.js';
import { prefersReducedMotion, textStyle } from '../ui.js';
import { burstCount, detuneCents, randomTilt, shakeAngle } from './juice.js';
import { HEARTS, WORDS } from '../dev/warmLook.js';

// Soft hearts (handoff task 2, dev ?hearts=1|2): pinks and golds, not orange-red.
const SOFT_TINTS = [0xf7a8c0, 0xf9c8d4, 0xffd98c, 0xf5c443, 0xffb98f];

export const FX_TEXTURE = 'fx';
export const FX_DEPTH = 50;
const MISS_POOL_SIZE = 3;

/** Draw the white 'heart' and 'sparkle' frames once; particles are tinted from the palette. */
export function ensureFxTexture(scene) {
  if (scene.textures.exists(FX_TEXTURE)) return;
  const tex = scene.textures.createCanvas(FX_TEXTURE, 64, 32);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.fillStyle = '#ffffff';
  // Heart in 0..32
  ctx.beginPath();
  ctx.moveTo(16, 28);
  ctx.bezierCurveTo(2, 18, 2, 6, 9, 5);
  ctx.bezierCurveTo(13, 4, 15, 7, 16, 10);
  ctx.bezierCurveTo(17, 7, 19, 4, 23, 5);
  ctx.bezierCurveTo(30, 6, 30, 18, 16, 28);
  ctx.fill();
  // Four-point sparkle in 32..64
  ctx.beginPath();
  ctx.moveTo(48, 2);
  ctx.quadraticCurveTo(50, 14, 62, 16);
  ctx.quadraticCurveTo(50, 18, 48, 30);
  ctx.quadraticCurveTo(46, 18, 34, 16);
  ctx.quadraticCurveTo(46, 14, 48, 2);
  ctx.fill();
  tex.add('heart', 0, 0, 0, 32, 32);
  tex.add('sparkle', 0, 32, 0, 32, 32);
  tex.refresh();
}

export class BoopFx {
  /**
   * @param scene a Phaser scene
   * @param opts.reducedMotion override prefers-reduced-motion (default: read from the device)
   * @param opts.rng random source (tests)
   */
  constructor(scene, { reducedMotion = prefersReducedMotion(), rng = Math.random } = {}) {
    this.scene = scene;
    this.reduced = !!reducedMotion;
    this.rng = rng;
    this.poses = new WeakMap();

    ensureFxTexture(scene);
    const pinks = [hex(PALETTE.accent), hex(PALETTE.accentSoft)];
    const golds = [hex(PALETTE.button), hex(PALETTE.buttonDeep)];
    const popHearts = {
      frame: ['heart', 'sparkle'],
      tint: [...pinks, ...golds, hex(PALETTE.accent)],
      speed: { min: PARTICLE_SPEED_MIN, max: PARTICLE_SPEED_MAX },
      angle: { min: 0, max: 360 },
      scale: { start: 1.1, end: 0.3 },
      alpha: { start: 1, end: 0 },
      rotate: { min: -40, max: 40 },
      gravityY: 500,
      lifespan: { min: PARTICLE_LIFESPAN_MS * 0.7, max: PARTICLE_LIFESPAN_MS },
      emitting: false,
    };
    // Soft: drift upward slowly, swell a little, then fade out instead of popping off.
    const softHearts = HEARTS && {
      frame: ['heart', 'heart', 'sparkle'],
      tint: SOFT_TINTS,
      speed: { min: 110, max: 240 },
      angle: { min: 200, max: 340 }, // mostly upward
      scale: { start: 0.9, end: 1.4, ease: 'Sine.easeOut' },
      alpha: { start: 0.85, end: 0, ease: 'Sine.easeIn' },
      rotate: { min: -15, max: 15 },
      gravityY: -40, // floats up
      lifespan: { min: 1000, max: 1500 },
      blendMode: HEARTS.blend,
      emitting: false,
    };
    this.emitter = scene.add.particles(0, 0, FX_TEXTURE, softHearts || popHearts).setDepth(FX_DEPTH);

    // Miss puff: a few soft, slow sparkles. Light and quiet on purpose.
    this.puff = scene.add
      .particles(0, 0, FX_TEXTURE, {
        frame: 'sparkle',
        tint: hex(PALETTE.bgDeep),
        speed: { min: 50, max: 110 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.55, end: 0.1 },
        alpha: { start: 0.9, end: 0 },
        lifespan: MISS_RING_MS,
        emitting: false,
      })
      .setDepth(FX_DEPTH);

    this.words = [];
    for (let i = 0; i < WORD_POOL_SIZE; i++) {
      const t = scene.add
        .text(0, 0, 'boop!', textStyle(WORD_SIZE, { stroke: WORDS?.stroke ?? PALETTE.white, strokeThickness: WORDS?.strokeW ?? 10 }))
        .setOrigin(0.5)
        .setDepth(FX_DEPTH + 1)
        .setVisible(false);
      if (WORDS) t.setShadow?.(0, 3, WORDS.shadow, 14, true, true);
      this.words.push({ text: t, tween: null });
    }
    this.wordNext = 0;

    // One big "achoo!" for the sneeze, centred on the play area, never under the finger.
    this.achoo = scene.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT * SNEEZE_WORD_Y, 'achoo!', textStyle(SNEEZE_WORD_SIZE, { stroke: WORDS?.sneezeStroke ?? PALETTE.white, strokeThickness: 18 }))
      .setOrigin(0.5)
      .setDepth(FX_DEPTH + 2)
      .setColor(WORDS?.sneezeFill ?? PALETTE.accent)
      .setVisible(false);
    if (WORDS) this.achoo.setShadow?.(0, 5, WORDS.shadow, 22, true, true);
    this.achooTweens = [];

    this.rings = [];
    for (let i = 0; i < MISS_POOL_SIZE; i++) {
      const ring = scene.add.circle(0, 0, MISS_RING_RADIUS).setDepth(FX_DEPTH).setVisible(false);
      ring.setStrokeStyle(5, hex(PALETTE.text), 1);
      this.rings.push({ ring, tweens: [] });
    }
    this.ringNext = 0;
  }

  /** Record a sprite's resting scale (call after fitting it). */
  static setBaseScale(sprite, scale) {
    sprite.setData?.('baseScale', scale);
  }

  /**
   * One boop. `point` is the tap point (game px), `level` the streak level 1..cap.
   * Returns { hitStopMs } for the caller to freeze movement (0 under reduced motion).
   */
  play(sprite, point, level = 1, { sneeze = false } = {}) {
    this.squish(sprite, sneeze);
    this.burst(point, level, sneeze);
    if (sneeze) this.bigAchoo();
    else this.word(point, 'boop!', false);
    this.haptic();
    this.sound(sneeze ? 'sneeze' : 'boop', level);
    if (this.reduced) return { hitStopMs: 0 };
    return { hitStopMs: sneeze ? SNEEZE_PAUSE_MS : HIT_STOP_MS };
  }

  /** The sneeze's big "achoo!": pops in, shakes side to side, then fades. Calm under reduced motion. */
  bigAchoo() {
    this.achooTweens.forEach((t) => t.stop());
    const t = this.achoo;
    const tweens = this.scene.tweens;
    t.setAlpha(1).setAngle(0).setScale(this.reduced ? 1 : 0.3).setVisible(true);
    const popMs = 180;
    const fadeMs = 300;
    this.achooTweens = [
      tweens.add({ targets: t, scale: 1, duration: this.reduced ? 1 : popMs, ease: WORDS ? 'Sine.Out' : 'Back.Out' }),
      tweens.add({
        targets: t,
        alpha: { from: 1, to: 0 },
        delay: SNEEZE_WORD_MS - fadeMs,
        duration: fadeMs,
        ease: WORDS ? 'Sine.In' : 'Quad.In',
        onComplete: () => t.setVisible(false),
      }),
    ];
    if (!this.reduced) {
      const swingMs = 70;
      const swings = Math.max(1, Math.round((SNEEZE_WORD_MS - fadeMs - popMs) / (swingMs * 2)));
      this.achooTweens.push(
        tweens.add({
          targets: t,
          angle: { from: -SNEEZE_WORD_SHAKE_DEG, to: SNEEZE_WORD_SHAKE_DEG },
          duration: swingMs,
          yoyo: true,
          repeat: swings - 1,
          ease: 'Sine.InOut',
          onComplete: () => t.setAngle(0),
        }),
      );
    }
  }

  /** Light miss cue: a quick ring with a tiny wobble and a puff at the tap point. No sound. */
  miss(point) {
    const slot = this.rings[this.ringNext];
    this.ringNext = (this.ringNext + 1) % this.rings.length;
    slot.tweens.forEach((t) => t.stop());
    const { ring } = slot;
    ring.setPosition(point.x, point.y).setScale(0.55).setAlpha(0.85).setAngle(0).setVisible(true);
    const tweens = this.scene.tweens;
    slot.tweens = [
      tweens.add({
        targets: ring,
        scale: 1.15,
        alpha: 0,
        duration: MISS_RING_MS,
        ease: 'Quad.Out',
        onComplete: () => ring.setVisible(false),
      }),
    ];
    if (!this.reduced) {
      // A tiny side-to-side wobble of the ring, so a miss reads as "not quite".
      const x0 = point.x;
      slot.tweens.push(
        tweens.addCounter({
          from: 0,
          to: 1,
          duration: MISS_RING_MS,
          onUpdate: (tw) => ring.setX(x0 + shakeAngle(tw.getValue(), 6, 2)),
        }),
      );
    }
    this.puff.explode(MISS_PUFF_COUNT, point.x, point.y);
  }

  /**
   * Chill mode's miss: the dog shakes its head, "nope", through the same pose as the squish
   * (so the two never fight). Ignored while a boop's squish is still playing. Nothing under
   * reduced motion. No sound, no score change.
   */
  nope(sprite, { deg = 9, ms = 480 } = {}) {
    if (this.reduced) return;
    const p = this.pose(sprite);
    if (p.tweens.some((t) => t.isPlaying?.())) return;
    p.tweens = [
      this.scene.tweens.addCounter({
        from: 0,
        to: 1,
        duration: ms,
        onUpdate: (tw) => {
          // Two and a half shakes, fading out.
          const t = tw.getValue();
          p.tilt = deg * (1 - t) * Math.sin(t * Math.PI * 5);
          this.applyPose(sprite, p);
        },
        onComplete: () => {
          p.tilt = 0;
          this.applyPose(sprite, p);
        },
      }),
    ];
  }

  // --- parts -------------------------------------------------------------

  pose(sprite) {
    let p = this.poses.get(sprite);
    if (!p) {
      p = { sx: 1, sy: 1, tilt: 0, shakeT: 1, shakeAmp: 0, tweens: [], firstScale: sprite.scaleX };
      this.poses.set(sprite, p);
    }
    return p;
  }

  applyPose(sprite, p) {
    if (!sprite.active && sprite.active !== undefined) return;
    const base = sprite.getData?.('baseScale') ?? p.firstScale ?? 1;
    sprite.setScale(base * p.sx, base * p.sy);
    sprite.setAngle(p.tilt + shakeAngle(p.shakeT, p.shakeAmp, SNEEZE_SHAKE_CYCLES));
  }

  squish(sprite, sneeze) {
    const p = this.pose(sprite);
    // Restart from the current pose: stop running tweens and fold any shake into the tilt.
    p.tweens.forEach((t) => t.stop());
    p.tilt += shakeAngle(p.shakeT, p.shakeAmp, SNEEZE_SHAKE_CYCLES);
    p.shakeAmp = 0;
    p.shakeT = 1;

    const apply = () => this.applyPose(sprite, p);
    const tilt = this.reduced || sneeze ? 0 : randomTilt(TILT_DEG, this.rng);
    const tweens = this.scene.tweens;
    p.tweens = [];
    const squashIn = tweens.add({
      targets: p,
      sx: 1 + SQUASH,
      sy: 1 - SQUASH,
      tilt,
      duration: SQUASH_IN_MS,
      ease: 'Quad.Out',
      onUpdate: apply,
      onComplete: () => {
        const back = tweens.add({
          targets: p,
          sx: 1,
          sy: 1,
          tilt: 0,
          duration: SPRING_BACK_MS,
          ease: 'Elastic.Out',
          easeParams: SPRING_EASE_PARAMS,
          onUpdate: apply,
          onComplete: apply,
        });
        p.tweens.push(back);
      },
    });
    p.tweens.push(squashIn);

    if (sneeze && !this.reduced) {
      p.shakeT = 0;
      p.shakeAmp = SNEEZE_SHAKE_DEG;
      p.tweens.push(
        tweens.add({ targets: p, shakeT: 1, duration: SNEEZE_SHAKE_MS, ease: 'Linear', onUpdate: apply, onComplete: apply }),
      );
    }
    apply();
  }

  burst(point, level, sneeze = false) {
    const n = burstCount(level, this.reduced);
    this.emitter.explode(sneeze && !this.reduced ? Math.round(n * SNEEZE_BURST_MULT) : n, point.x, point.y);
  }

  word(point, label, sneeze) {
    const slot = this.words[this.wordNext];
    this.wordNext = (this.wordNext + 1) % this.words.length;
    slot.tween?.stop();
    const t = slot.text;
    t.setText(label)
      .setColor(sneeze ? (WORDS?.sneezeFill ?? PALETTE.accent) : (WORDS?.fill ?? PALETTE.text))
      .setPosition(point.x, point.y - 40)
      .setAlpha(1)
      .setScale(this.reduced ? 1 : 0.6)
      .setVisible(true);
    slot.tween = this.scene.tweens.add({
      targets: t,
      y: point.y - 40 - (this.reduced ? 0 : WORD_RISE_PX),
      alpha: { from: 1, to: 0 },
      scale: 1,
      duration: WORDS ? WORD_POP_MS * 2 : WORD_POP_MS, // soft words float up slower
      ease: WORDS ? 'Sine.Out' : 'Cubic.Out',
      onComplete: () => t.setVisible(false),
    });
  }

  haptic() {
    try {
      if (typeof navigator !== 'undefined') navigator.vibrate?.(HAPTIC_MS);
    } catch {
      /* no vibration: nothing to do */
    }
  }

  sound(key, level) {
    try {
      if (!this.scene.cache?.audio?.exists(key)) return;
      this.scene.sound.play(key, { detune: detuneCents(level, { rng: this.rng }) });
    } catch {
      /* audio locked or unavailable: effects still play */
    }
  }

  destroy() {
    this.emitter?.destroy();
    this.puff?.destroy();
    this.words.forEach((w) => (w.tween?.stop(), w.text.destroy()));
    this.rings.forEach((r) => (r.tweens.forEach((t) => t.stop()), r.ring.destroy()));
  }
}
