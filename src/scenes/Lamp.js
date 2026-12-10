import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  HUD_HEIGHT,
  MAX_FRAME_DELTA_MS,
  LAMP_DOG_D,
  LAMP_BUBBLE_FIT,
  LAMP_DOG_TINT,
  LAMP_LIQUID_PINK,
  LAMP_GLOW_LEVEL,
  LAMP_HALO_ALPHA,
  LAMP_MOON_FRAME,
  LAMP_TOP,
  LAMP_BG_DIM,
  LAMP_ART,
  LAMP_WARM_START,
} from '../config.js';
import { addBackground, prefersReducedMotion } from '../ui.js';
import { addPauseButton, openPauseMenu, PAUSE_DEPTH } from '../theme/pauseMenu.js';
import { chooseDog } from '../data/roster.js';
import { bubbleCanvas } from '../byod/runtime.js';
import { glassAt, createWax, stepWax, createDogBlob, pokeDog, stepDogBlob, dogWobble } from '../logic/lampSim.js';
import { createWaxView } from '../fx/lampWax.js';

// Back to front: background (-100), dim, the wax view (created first, depth 0), the dog bubble and
// its rim, the glass reflections, the lamp's metal cap and base, the pause sticker.
const DIM_DEPTH = -90;
const HALO_W = 5.5; // the base glow's size, in glass widths (Amanda, Dec 9: spill out more)
const HALO_H = 4.5;
const DOG_DEPTH = 10;
const REFLECT_DEPTH = 20;
const METAL_DEPTH = 30;
const HUD_DEPTH = 100;
const DIM_COLOUR = 0x1f1d4a; // deep indigo: the moon sky at dusk
const RIM_COLOUR = 0xff8a3d; // the wax's orange
const RIM_W = 6;

// Texture, JSON and audio keys. Lamp px = game px.
const KEYS = { metal: 'lamp-metal', glass: 'lamp-glass', data: 'lamp-glass-data', reflections: 'lamp-reflections', bloop: 'bloop' };
const BLOOP_DATA = 'lamp-bloop-data'; // the bloop's bytes, before decoding
const OPTIONAL = new Set([KEYS.reflections, BLOOP_DATA]); // missing: Lamp goes on quietly without them

// Set once the bloop turns out to be missing (a 404, or the dev server's page instead of a sound),
// so later Lamp visits this session don't ask for it again. A reload asks again.
let bloopMissing = false;
/** Forget a missing bloop, as a reload would (tests). */
export function forgetMissingBloop() {
  bloopMissing = false;
}

/**
 * The dog bubble's diameter: LAMP_DOG_D, or less in a narrow glass (0.85 of its narrowest width
 * over the middle 80% of its height, so it has room to drift; the narrow join under the cap and
 * the one above the base don't count).
 */
export function dogDiameter(profile) {
  const { top, bottom } = profile;
  const h = bottom - top;
  let narrow = Infinity;
  for (let y = top + 0.1 * h; y <= bottom - 0.1 * h; y += 1) {
    const g = glassAt(profile, y);
    if (g) narrow = Math.min(narrow, g.right - g.left);
  }
  return Math.min(LAMP_DOG_D, 0.85 * narrow);
}

/**
 * Where the dog's whole picture sits in the bubble's square canvas (Amanda, Dec 9: show the whole
 * picture, not a square around the nose). 'square': the picture fits the square edge to edge;
 * 'circle': it fits inside the circle, corners included. Returns { side, dx, dy } in picture px.
 */
export function bubbleFrame(w, h, fit = 'square') {
  const side = fit === 'circle' ? Math.hypot(w, h) : Math.max(w, h);
  return { side, dx: (side - w) / 2, dy: (side - h) / 2 };
}

/**
 * Zoom a full-screen photo (w x h) by `zoom` and place its point `focus` at screen point `to`, but
 * never leave a gap: the photo always covers the screen. Returns { x, y, scale } (origin top left).
 * Amanda, Dec 9: the lamp hid the moon, so the moon photo is framed with the moon beside the lamp.
 */
export function panZoom({ w, h, zoom, focus, to }) {
  const clamp = (v, lo) => Math.min(0, Math.max(lo, v));
  return { x: clamp(to.x - focus.x * zoom, w - w * zoom), y: clamp(to.y - focus.y * zoom, h - h * zoom), scale: zoom };
}

/** A soft round glow (warm light from the bulb), made once as a canvas texture. */
function haloTexture(scene) {
  const key = 'lamp-halo';
  if (scene.textures.exists(key)) return key;
  const size = 256;
  const tex = scene.textures.createCanvas?.(key, size, size);
  const ctx = tex?.getContext?.() ?? tex?.context;
  if (!ctx?.createRadialGradient) return null;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 196, 150, 1)');
  g.addColorStop(0.45, 'rgba(255, 120, 150, 0.45)');
  g.addColorStop(1, 'rgba(255, 90, 140, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  tex.refresh?.();
  return key;
}

/** The whole picture, centred in a square canvas (transparent round it), ready for bubbleCanvas. */
function framedPicture(img) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const c = typeof document !== 'undefined' ? document.createElement?.('canvas') : null;
  const ctx = c?.getContext?.('2d');
  if (!ctx || !w || !h) return null;
  const { side, dx, dy } = bubbleFrame(w, h, LAMP_BUBBLE_FIT);
  c.width = Math.ceil(side);
  c.height = Math.ceil(side);
  ctx.drawImage(img, dx, dy, w, h);
  return c;
}

/** The dog's round bubble texture, made once per photo; the plain photo if there's no canvas. */
function bubbleTexture(scene, photo) {
  const key = `lamp-bubble-${photo.key}`;
  if (scene.textures.exists(key)) return key;
  const framed = framedPicture(scene.textures.get(photo.key).getSourceImage());
  const canvas = framed && bubbleCanvas(framed);
  if (!canvas) return photo.key;
  scene.textures.addCanvas(key, canvas);
  return key;
}

// Lamp: a desk toy. The dog floats as a bubble among the wax in Amanda's lava lamp; poke it and it
// bloops and drifts away. No timer, score or end; Home (in the pause menu) goes back to Start.
// Data in: { selection }. The art loads the first time Lamp opens (LAMP_ART).
export class Lamp extends Phaser.Scene {
  constructor() {
    super('Lamp');
  }

  init(data) {
    this.selection = data?.selection;
  }

  create() {
    this.built = false;
    this.leaving = false;
    this.closed = false; // true once the scene shuts down (a late download must not build)
    this.pausedByHide = false;
    this.userPaused = false;
    this.pauseMenu = null;
    this.view = null;
    this.wax = null;
    this.blob = null;
    // One dog for the whole visit, Random included (a desk companion keeps its identity).
    this.dog = chooseDog(this.registry.get('roster') || [], this.selection);
    if (!this.dog || !this.dog.photos?.length) {
      this.scene.start('Start');
      return;
    }
    this.photo = this.dog.photos[Math.floor(Math.random() * this.dog.photos.length)];
    this.reduced = prefersReducedMotion();

    const bg = addBackground(this, { screen: 'lamp' });
    if (LAMP_MOON_FRAME && bg?.texture?.key === 'bg-moon') {
      // The moon beside the lamp, not behind it (Amanda, Dec 9).
      const v = panZoom({ w: GAME_WIDTH, h: GAME_HEIGHT, ...LAMP_MOON_FRAME });
      bg.setScale(bg.scaleX * v.scale, bg.scaleY * v.scale).setPosition(v.x, v.y);
    }
    this.dim = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, DIM_COLOUR, LAMP_BG_DIM).setOrigin(0).setDepth(DIM_DEPTH);
    this.pauseBtn = addPauseButton(this, { y: (HUD_HEIGHT - 6) / 2, depth: HUD_DEPTH, onTap: () => this.openPause() });

    this.input.on('pointerdown', this.onTap, this);
    this.onHidden = () => this.pause();
    this.onVisible = () => this.resume();
    this.game.events.on('hidden', this.onHidden);
    this.game.events.on('visible', this.onVisible);
    this.events.once('shutdown', this.cleanup, this);

    if (this.hasArt()) this.buildLamp();
    this.loadArt();
  }

  hasArt() {
    return this.textures.exists(KEYS.metal) && this.textures.exists(KEYS.glass) && this.cache.json.exists(KEYS.data);
  }

  // ---- Lazy loading (like Chill's music) ---------------------------------------

  /** Download what's missing: the art (unless cached) and the bloop (until it exists, or is known missing). */
  loadArt() {
    const L = this.load;
    const wantBloop = !bloopMissing && !this.cache.audio.exists(KEYS.bloop) && typeof this.sound.decodeAudio === 'function'; // Web Audio only
    if (this.hasArt() && !wantBloop) return;
    L.setPath(import.meta.env.BASE_URL);
    if (!this.textures.exists(KEYS.metal)) L.image(KEYS.metal, LAMP_ART.metal);
    if (!this.textures.exists(KEYS.glass)) L.image(KEYS.glass, LAMP_ART.glass);
    if (!this.cache.json.exists(KEYS.data)) L.json(KEYS.data, LAMP_ART.data);
    if (!this.textures.exists(KEYS.reflections)) L.image(KEYS.reflections, LAMP_ART.reflections);
    if (wantBloop) L.binary(BLOOP_DATA, LAMP_ART.bloop);
    L.on('loaderror', this.onLoadError, this);
    L.once('complete', this.onArtLoaded, this);
    L.start();
  }

  /**
   * The bloop is optional (Amanda records it later). It comes down as plain bytes and is decoded
   * only if it's really a sound: a missing file is a 404 on GitHub Pages, but the dev server
   * answers with the page itself, which Phaser's audio loader would try to decode and log an error.
   */
  decodeBloop() {
    const data = this.cache.binary.get(BLOOP_DATA);
    this.cache.binary.remove(BLOOP_DATA);
    if (this.cache.audio.exists(KEYS.bloop)) return;
    if (!(data instanceof ArrayBuffer) || !data.byteLength) {
      if (data !== undefined) bloopMissing = true; // an empty answer (a 404 never reaches the cache)
      return;
    }
    const head = String.fromCharCode(...new Uint8Array(data, 0, Math.min(64, data.byteLength)));
    if (head.trimStart().startsWith('<')) {
      bloopMissing = true; // a web page, not a sound
      return;
    }
    this.sound.decodeAudio(KEYS.bloop, data); // into the audio cache, for this and later visits
  }

  onLoadError(file) {
    if (file?.key === BLOOP_DATA) bloopMissing = true;
    if (OPTIONAL.has(file?.key)) return;
    console.warn(`Could not load ${file?.key} (${file?.src})`);
  }

  onArtLoaded() {
    this.load.off('loaderror', this.onLoadError, this);
    this.decodeBloop();
    // Not sys.isActive(): that's false during create() (see Chill.startMusic).
    if (this.leaving || this.closed || this.built) return;
    if (this.hasArt()) this.buildLamp(); // otherwise warned above; the pause button still goes Home
  }

  // ---- The lamp ------------------------------------------------------------------

  buildLamp() {
    if (this.built) return;
    const data = this.cache.json.get(KEYS.data);
    const profile = data.glass;
    const x = Math.round((GAME_WIDTH - data.width) / 2);
    const y = LAMP_TOP;
    this.lampX = x;
    const { reduced } = this;

    this.wax = createWax({ profile, reduced, warm: LAMP_WARM_START }); // opens mid-flow
    this.view = createWaxView(this, { x, y, width: data.width, height: data.height, profile, reduced, glowLevel: LAMP_GLOW_LEVEL });
    // The bulb's light spilling round the base of the glass (Amanda, Dec 9), behind the lamp.
    const haloKey = LAMP_HALO_ALPHA[LAMP_GLOW_LEVEL] > 0 && haloTexture(this);
    if (haloKey) {
      const last = profile.rows[profile.rows.length - 1];
      const glassW = last[2] - last[1];
      this.halo = this.add.image(x + (last[1] + last[2]) / 2, y + profile.bottom - glassW * 0.35, haloKey) // centred a little up the glass
        .setDisplaySize(glassW * HALO_W, glassW * HALO_H) // wide and tall, so it spills well past the base
        .setAlpha(LAMP_HALO_ALPHA[LAMP_GLOW_LEVEL])
        .setBlendMode('ADD') // light adds to the sky behind it
        .setDepth(DIM_DEPTH + 1);
    }
    this.blob = createDogBlob({ profile, r: dogDiameter(profile) / 2, reduced }); // r may shrink to fit

    const key = bubbleTexture(this, this.photo);
    this.bubble = this.add.image(0, 0, key).setDepth(DOG_DEPTH);
    // The bubble is the circle inside the square texture; a plain photo fits inside the circle.
    const fit = key === this.photo.key ? Math.max : Math.min;
    this.bubble.setScale((2 * this.blob.r) / fit(this.bubble.width, this.bubble.height));
    // A pinkish cast, as if the dog is in the lamp (Amanda, Dec 9), between the photo and the rim.
    this.tint = this.add.circle(0, 0, this.blob.r, LAMP_LIQUID_PINK, 1).setAlpha(LAMP_DOG_TINT).setDepth(DOG_DEPTH + 0.5);
    this.rim = this.add.graphics().setDepth(DOG_DEPTH + 1);
    this.rim.lineStyle(RIM_W * 2, RIM_COLOUR, 0.3);
    this.rim.strokeCircle(0, 0, this.blob.r + RIM_W / 2);
    this.rim.lineStyle(RIM_W, RIM_COLOUR, 1);
    this.rim.strokeCircle(0, 0, this.blob.r);

    if (this.textures.exists(KEYS.reflections)) this.add.image(x, y, KEYS.reflections).setOrigin(0).setDepth(REFLECT_DEPTH);
    this.add.image(x, y, KEYS.metal).setOrigin(0).setDepth(METAL_DEPTH);
    this.built = true;
    if (this.userPaused || this.pausedByHide) this.view.setPaused(true);
    this.placeDog();
  }

  /** The bubble follows the dog; only the rim wobbles, so the face stays steady. */
  placeDog() {
    const gx = this.lampX + this.blob.x;
    const gy = LAMP_TOP + this.blob.y;
    this.bubble.setPosition(gx, gy);
    this.tint.setPosition(gx, gy);
    const { sx, sy } = dogWobble(this.blob, this.blob.timeMs);
    this.rim.setPosition(gx, gy).setScale(sx, sy);
  }

  update(_time, delta) {
    if (!this.built || this.leaving || this.userPaused || this.pausedByHide) return;
    const dt = Math.min(delta, MAX_FRAME_DELTA_MS);
    stepWax(this.wax, dt);
    stepDogBlob(this.blob, dt);
    this.view.draw(this.wax, dt);
    this.placeDog();
  }

  // ---- Taps ------------------------------------------------------------------------

  onTap(pointer) {
    if (!this.built || this.leaving || this.userPaused) return;
    if (this.scene.get('Hud')?.isOver?.(pointer)) return;
    if (!pokeDog(this.blob, pointer.x - this.lampX, pointer.y - LAMP_TOP)) return; // a miss: nothing
    if (this.cache.audio.exists(KEYS.bloop)) this.sound.play(KEYS.bloop);
  }

  // ---- Pause, hidden, home -----------------------------------------------------------

  openPause() {
    if (this.leaving || this.userPaused) return;
    this.userPaused = true;
    this.view?.setPaused(true);
    this.pauseMenu = openPauseMenu(this, { depth: PAUSE_DEPTH, onKeep: () => this.closePause(), onHome: () => this.goHome() });
  }

  closePause() {
    if (!this.userPaused || this.leaving) return;
    this.pauseMenu?.destroy();
    this.pauseMenu = null; // its destroy() isn't safe to call twice
    this.userPaused = false;
    if (!this.pausedByHide) this.view?.setPaused(false);
  }

  goHome() {
    if (this.leaving) return;
    this.leaving = true;
    this.scene.start('Start');
  }

  pause() {
    if (this.leaving || this.pausedByHide) return;
    this.pausedByHide = true;
    this.view?.setPaused(true);
    this.scene.pause();
  }

  resume() {
    if (!this.pausedByHide) return;
    this.pausedByHide = false;
    this.scene.resume();
    if (!this.userPaused) this.view?.setPaused(false);
  }

  cleanup() {
    this.closed = true;
    this.input.off('pointerdown', this.onTap, this);
    this.game.events.off('hidden', this.onHidden);
    this.game.events.off('visible', this.onVisible);
    this.load.off('complete', this.onArtLoaded, this);
    this.load.off('loaderror', this.onLoadError, this);
    this.view?.destroy();
    this.view = null;
    this.pauseMenu = null; // Phaser destroys the scene's game objects itself
  }
}
