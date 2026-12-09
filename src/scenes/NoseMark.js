import Phaser from 'phaser';
import builtIn from '../data/dogs.json';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  HUD_HEIGHT,
  MIN_HITBOX_PX,
  MIN_HITBOX_MOUSE_PX,
  MOUSE_HITBOX_SCALE,
  NAME_MAX_CHARS,
  DEFAULT_DOG_NAME,
  NOSE_DEFAULT_R,
  NOSE_R_MIN,
  NOSE_R_MAX,
  BG_REMOVE_TIMEOUT_MS,
  BG_DOWNLOAD_MB,
  BG_REMOVE_ENABLED,
} from '../config.js';
import { PALETTE, hex } from '../palette.js';
import { addBackground, addButton, addTextCard, cssToGame, textStyle } from '../ui.js';
import { PET_TEXT_LABELS } from '../dev/colourLook.js';
import { noseCentre, noseRadius, isBoop, isMousePointer } from '../logic/hitbox.js';
import { BoopFx } from '../fx/BoopFx.js';
import { addBlobTexture, dogStore, refreshRoster } from '../byod/runtime.js';
import { DogLimitError, DogSaveError } from '../byod/store.js';
import { cleanName } from '../byod/names.js';
import { theme } from '../theme/index.js';
import { fontStack } from '../theme/sticker.js';
import { noseIntoRect, noseOutOfRect } from '../byod/crop.js';
import { formatNoseExport, roundNose } from '../byod/noseExport.js';

// Layout (game px)
// The name field sits in the upper half so the on-screen keyboard never covers it.
// The heading sits up in the band beside the mute button, so it doesn't crowd the name label
// (Amanda's iPhone test, Dec 6: "Boop it! Does it feel right?" sat right on "Your pet's name").
const TITLE_Y = HUD_HEIGHT - 34;
const NAME_LABEL_Y = HUD_HEIGHT + 54;
const NAME_Y = HUD_HEIGHT + 122;
const AREA = { x: 40, y: HUD_HEIGHT + 190, w: GAME_WIDTH - 80, h: 430 };
const SIZE_LABEL_Y = AREA.y + AREA.h + 25;
const SLIDER_Y = SIZE_LABEL_Y + 65;
const MSG_Y = SLIDER_Y + 90;
const ROW_A = GAME_HEIGHT - 220;
const ROW_B = GAME_HEIGHT - 100;
const SIZE_STEP = 0.01;
const BG_LABEL = `Remove background\n(about ${BG_DOWNLOAD_MB} MB)`;
const BG_UNAVAILABLE = "Background removal isn't available — your cropped photo is fine";
const BG_NO_DOG = "Couldn't find a pet to cut out — your cropped photo is fine";

let textureSeq = 0;

/** Dev only: jump to the nose marker for built-in photos (all of dogs.json by default). */
export function startDevMarking(game, keys) {
  const list = keys?.length ? keys : builtIn.dogs.flatMap((d) => d.photos.map((p) => p.key));
  for (const s of game.scene.getScenes(true)) if (s.sys.settings.key !== 'Hud') game.scene.stop(s.sys.settings.key);
  game.scene.start('NoseMark', { mode: 'dev', keys: list });
}

/**
 * Mark the nose. data:
 *   { blob, width, height, original? }  from PhotoCrop (original = the uncropped photo, for Back)
 *   { mode: 'dev', keys: [...] }        dev only: step through built-in textures, export noses
 * Save → dogStore.save, refreshRoster, then 'Start' { toast, select }.
 */
export class NoseMark extends Phaser.Scene {
  constructor() {
    super('NoseMark');
    if (import.meta.env.DEV && typeof window !== 'undefined') {
      // In the browser console: boopityMarkNoses() or boopityMarkNoses(['tek-2'])
      window.boopityMarkNoses = (keys) => startDevMarking(this.game, keys);
    }
  }

  init(data = {}) {
    this.dev = data.mode === 'dev' && import.meta.env.DEV;
    this.original = data.original ?? null;
    this.photo = !this.dev && data.blob ? { blob: data.blob, width: data.width, height: data.height } : null;
    this.devKeys = this.dev ? (data.keys ?? []).filter((k) => typeof k === 'string') : [];
    this.devIndex = 0;
    this.devNoses = new Map(); // key -> nose
    this.owned = new Set(); // texture keys this scene made
    this.textureKey = null;
    this.nose = null;
    this.r = NOSE_DEFAULT_R;
    this.trying = false;
    this.busy = false;
    this.undo = null; // { photo, textureKey, box } while a background removal can be undone
    this.alive = true;
  }

  create() {
    addBackground(this, { screen: 'pet' });
    this.events.once('shutdown', this.cleanup, this);
    if (!this.photo && !(this.dev && this.devKeys.length)) {
      this.scene.start('Start');
      return;
    }

    this.title = this.add
      .text(GAME_WIDTH / 2, TITLE_Y, "Tap your pet's nose", textStyle(32, { align: 'center' }))
      .setOrigin(0.5);
    this.circle = this.add.graphics().setDepth(5);
    this.msg = this.add
      .text(GAME_WIDTH / 2, MSG_Y, '', textStyle(26, { align: 'center', wordWrap: { width: GAME_WIDTH - 80 } }))
      .setOrigin(0.5);
    if (PET_TEXT_LABELS) {
      addTextCard(this, this.title, { angle: -1.5 });
      this.redrawMsgCard = addTextCard(this, this.msg, { padX: 22, padY: 8 });
    }

    this.addSlider();
    if (!this.dev) this.addNameInput();
    this.addButtons();

    try {
      this.fx = new BoopFx(this);
    } catch (e) {
      console.warn('BoopFx unavailable; using a quiet fallback', e);
      this.fx = { play: () => ({ hitStopMs: 0 }), miss: () => {}, destroy: () => {} };
    }

    this.input.on('pointerdown', this.onTap, this);
    this.scale.on('resize', this.drawNose, this);

    if (this.dev) this.showDevPhoto(0);
    else this.loadPhoto(this.photo.blob).then((key) => key && this.showSprite(key));
  }

  // --- photo -------------------------------------------------------------

  async loadPhoto(blob) {
    const key = `byod-nose-${++textureSeq}`;
    this.owned.add(key);
    try {
      await addBlobTexture(this, key, blob, { bubble: true });
    } catch {
      if (this.alive) this.say("That photo didn't work — try another");
      return null;
    }
    if (!this.alive) {
      if (this.textures.exists(key)) this.textures.remove(key);
      return null;
    }
    return key;
  }

  showSprite(key) {
    this.textureKey = key;
    const src = this.textures.get(key).getSourceImage();
    const w = src.width;
    const h = src.height;
    this.fit = Math.min(AREA.w / w, AREA.h / h);
    if (!this.sprite) {
      this.sprite = this.add.image(0, 0, key).setDepth(1);
    } else {
      this.tweens.killTweensOf(this.sprite);
      this.sprite.setTexture(key).setAngle(0);
    }
    this.sprite.setPosition(AREA.x + AREA.w / 2, AREA.y + AREA.h / 2).setScale(this.fit);
    BoopFx.setBaseScale(this.sprite, this.fit);
    this.drawNose();
    this.refreshButtons();
  }

  /** The sprite at rest (no squish or tilt), so hit tests match the drawn circle. */
  rest() {
    const s = this.sprite;
    return { x: s.x, y: s.y, width: s.width, height: s.height, scaleX: this.fit, scaleY: this.fit, rotation: 0, originX: 0.5, originY: 0.5 };
  }

  hitOpts(pointer) {
    const opts = { minHitboxCss: MIN_HITBOX_PX, cssToGame: cssToGame(this) };
    // "Try it" matches the game: mouse/trackpad clicks get the bigger target.
    if (pointer && isMousePointer(pointer)) Object.assign(opts, { mouse: true, mouseScale: MOUSE_HITBOX_SCALE, minHitboxMouseCss: MIN_HITBOX_MOUSE_PX });
    return opts;
  }

  // --- input -------------------------------------------------------------

  onTap(pointer, over) {
    if (!this.sprite || this.busy) return;
    if (this.scene.get('Hud')?.isOver?.(pointer)) return;
    if (over?.length) return; // a button
    const point = { x: pointer.x, y: pointer.y };
    if (this.trying) {
      if (isBoop(point, this.rest(), this.nose, this.hitOpts(pointer))) this.fx.play(this.sprite, point, 1);
      else this.fx.miss(point);
      return;
    }
    const r = this.rest();
    const dw = r.width * this.fit;
    const dh = r.height * this.fit;
    const fx = (point.x - (r.x - dw / 2)) / dw;
    const fy = (point.y - (r.y - dh / 2)) / dh;
    if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return; // off the photo
    this.nose = { x: fx, y: fy, r: this.r };
    if (this.dev) this.devNoses.set(this.devKeys[this.devIndex], this.nose);
    this.drawNose();
    this.refreshButtons();
    if (!this.dev) this.say('');
  }

  drawNose() {
    const g = this.circle?.clear();
    if (!g || !this.sprite || !this.nose) return;
    const rest = this.rest();
    const c = noseCentre(rest, this.nose);
    const hit = noseRadius(rest, this.nose, this.hitOpts());
    const drawn = this.nose.r * rest.width * this.fit;
    // The filled circle is the real hitbox (never under 44 CSS px across).
    g.fillStyle(hex(PALETTE.accent), this.trying ? 0.15 : 0.3);
    g.fillCircle(c.x, c.y, hit);
    g.lineStyle(5, hex(PALETTE.accent), 1);
    g.strokeCircle(c.x, c.y, hit);
    if (drawn < hit - 2) {
      // The slider is below the minimum: show the requested size too, so it visibly moves.
      g.lineStyle(2, 0xffffff, 0.9);
      g.strokeCircle(c.x, c.y, Math.max(2, drawn));
    }
    g.fillStyle(0xffffff, 1);
    g.fillCircle(c.x, c.y, 5);
  }

  // --- DOM controls -----------------------------------------------------

  addSlider() {
    const sizeLabel = this.add.text(GAME_WIDTH / 2, SIZE_LABEL_Y, 'Nose size', textStyle(28)).setOrigin(0.5);
    if (PET_TEXT_LABELS) addTextCard(this, sizeLabel, { angle: 1.2, padY: 6 });
    // Taps work too (WCAG 2.5.7): − and + change the size without dragging.
    this.sizeDown = addButton(this, AREA.x + 55, SLIDER_Y, '−', () => this.setR(this.r - SIZE_STEP), {
      w: 110,
      h: 96,
      size: 48,
      fill: PALETTE.white,
    });
    this.sizeUp = addButton(this, AREA.x + AREA.w - 55, SLIDER_Y, '+', () => this.setR(this.r + SIZE_STEP), {
      w: 110,
      h: 96,
      size: 48,
      fill: PALETTE.white,
    });
    const el = document.createElement('input');
    el.type = 'range';
    el.min = String(NOSE_R_MIN);
    el.max = String(NOSE_R_MAX);
    el.step = '0.005';
    el.value = String(this.r);
    el.setAttribute('aria-label', 'Nose size');
    // At least 46 CSS px tall to touch, whatever the canvas scale.
    const h = Math.ceil(Math.max(60, 46 * cssToGame(this)));
    Object.assign(el.style, { width: '360px', height: `${h}px`, accentColor: PALETTE.buttonDeep, margin: '0' });
    el.addEventListener('input', () => this.setR(parseFloat(el.value), false));
    this.sliderEl = el;
    this.add.dom(GAME_WIDTH / 2, SLIDER_Y, el);
  }

  setR(v, syncSlider = true) {
    if (!Number.isFinite(v) || this.busy) return;
    this.r = Math.min(NOSE_R_MAX, Math.max(NOSE_R_MIN, Math.round(v * 1000) / 1000));
    if (syncSlider && this.sliderEl) this.sliderEl.value = String(this.r);
    if (this.nose) {
      this.nose = { ...this.nose, r: this.r };
      if (this.dev) this.devNoses.set(this.devKeys[this.devIndex], this.nose);
    }
    this.drawNose();
  }

  addNameInput() {
    const ctg = cssToGame(this);
    // DOM elements scale with the canvas: keep the text at least 16 CSS px on screen (iOS
    // zooms into smaller inputs on focus) and the field at least 46 CSS px tall.
    const fontPx = Math.ceil(Math.max(40, 17 * ctg));
    const heightPx = Math.ceil(Math.max(84, 46 * ctg, fontPx * 1.8));
    const label = document.createElement('label');
    label.htmlFor = 'byod-dog-name';
    label.textContent = "Your pet's name"; // textContent: plain text
    Object.assign(label.style, {
      fontFamily: fontStack(theme().font), // Nunito, like the rest of the game
      fontSize: `${Math.ceil(Math.max(28, 14 * ctg))}px`,
      fontWeight: 'bold',
      color: PALETTE.text,
      whiteSpace: 'nowrap',
    });
    if (PET_TEXT_LABELS) {
      // The cream sticker card, in CSS (this label is a DOM element, not drawn by Phaser).
      Object.assign(label.style, {
        display: 'inline-block',
        background: PALETTE.white,
        border: `2.5px solid ${PALETTE.text}`,
        borderRadius: '18px',
        padding: '4px 22px',
        boxShadow: `0 0 0 5px ${PALETTE.white}, 0 6px 12px rgba(30, 61, 23, 0.12)`,
        transform: 'rotate(1.5deg)',
      });
    }
    this.add.dom(GAME_WIDTH / 2, NAME_LABEL_Y, label);

    const el = document.createElement('input');
    el.id = 'byod-dog-name';
    el.type = 'text';
    el.maxLength = NAME_MAX_CHARS;
    el.placeholder = DEFAULT_DOG_NAME;
    el.autocomplete = 'off';
    el.spellcheck = false;
    el.setAttribute('autocapitalize', 'words');
    el.setAttribute('enterkeyhint', 'done');
    Object.assign(el.style, {
      width: '560px',
      height: `${heightPx}px`,
      boxSizing: 'border-box',
      padding: '0 24px',
      fontFamily: fontStack(theme().font), // Nunito, like the rest of the game
      fontSize: `${fontPx}px`,
      fontWeight: 'bold',
      color: PALETTE.text,
      background: PALETTE.white,
      border: `4px solid ${PALETTE.text}`,
      borderRadius: '24px',
      textAlign: 'center',
      outline: 'none',
    });
    // Phaser may capture some keys (preventDefault) for other scenes; let typing through.
    el.addEventListener('focus', () => {
      this.input.keyboard?.disableGlobalCapture();
      el.scrollIntoView?.({ block: 'nearest' });
    });
    el.addEventListener('blur', () => this.input.keyboard?.enableGlobalCapture());
    el.addEventListener('keydown', (e) => e.key === 'Enter' && el.blur());
    this.nameEl = el;
    // Taller than the slot when the canvas is tiny: keep its top below the label.
    this.add.dom(GAME_WIDTH / 2, Math.max(NAME_Y, NAME_LABEL_Y + 20 + heightPx / 2), el);
  }

  addDevTextarea(text) {
    if (!this.exportEl) {
      const el = document.createElement('textarea');
      el.readOnly = true;
      el.setAttribute('aria-label', 'Nose JSON');
      Object.assign(el.style, {
        width: '640px',
        height: '130px',
        boxSizing: 'border-box',
        fontFamily: 'ui-monospace, Menlo, monospace',
        fontSize: '18px',
        color: PALETTE.text,
        background: PALETTE.white,
        border: `3px solid ${PALETTE.text}`,
        borderRadius: '12px',
        padding: '8px',
      });
      this.exportEl = el;
      this.add.dom(GAME_WIDTH / 2, NAME_Y - 10, el);
    }
    this.exportEl.value = text; // .value only: shown as plain text
  }

  // --- buttons ---------------------------------------------------------

  addButtons() {
    const small = { w: 300, h: 96, size: 32 };
    // Without "Remove background", "Try it" has the row to itself (beta).
    const tryX = this.dev || BG_REMOVE_ENABLED ? 190 : GAME_WIDTH / 2;
    this.tryBtn = addButton(this, tryX, ROW_A, 'Try it', () => this.toggleTry(), { ...small, fill: PALETTE.accentSoft });
    if (this.dev) {
      this.exportBtn = addButton(this, 530, ROW_A, 'Export JSON', () => this.exportDev(), { ...small, fill: PALETTE.white });
      this.prevBtn = addButton(this, 190, ROW_B, 'Prev', () => this.showDevPhoto(this.devIndex - 1), { ...small, fill: PALETTE.white });
      this.nextBtn = addButton(this, 530, ROW_B, 'Next', () => this.showDevPhoto(this.devIndex + 1), small);
      this.doneBtn = addButton(this, GAME_WIDTH - 90, TITLE_Y, 'Done', () => this.scene.start('Start'), {
        w: 140,
        h: 64,
        size: 26,
        fill: PALETTE.white,
      });
      return;
    }
    if (BG_REMOVE_ENABLED) this.bgBtn = addButton(this, 530, ROW_A, BG_LABEL, () => this.toggleBackground(), { ...small, size: 26, fill: PALETTE.white });
    this.backBtn = addButton(this, 190, ROW_B, 'Back', () => this.back(), { ...small, fill: PALETTE.white });
    this.saveBtn = addButton(this, 530, ROW_B, 'Save', () => this.save(), small);
  }

  refreshButtons() {
    const ready = !!this.sprite && !this.busy;
    const marked = ready && !!this.nose;
    this.tryBtn?.setEnabled(marked);
    this.saveBtn?.setEnabled(marked);
    this.bgBtn?.setEnabled(ready);
    this.backBtn?.setEnabled(!this.busy);
    this.exportBtn?.setEnabled(marked || (this.dev && this.devNoses.size > 0));
    this.prevBtn?.setEnabled(!this.busy && this.devIndex > 0);
    this.nextBtn?.setEnabled(!this.busy && this.devIndex < this.devKeys.length - 1);
    if (this.nameEl) this.nameEl.disabled = this.busy;
    if (this.sliderEl) this.sliderEl.disabled = this.busy;
    this.sizeDown?.setEnabled(!this.busy);
    this.sizeUp?.setEnabled(!this.busy);
  }

  setBusy(on) {
    this.busy = on;
    this.refreshButtons();
  }

  say(text) {
    this.msg?.setText(text);
    this.redrawMsgCard?.();
  }

  toggleTry() {
    if (!this.nose) return;
    this.trying = !this.trying;
    this.tryBtn.setLabel(this.trying ? 'Move nose' : 'Try it');
    this.title.setText(this.trying ? 'Boop it! Does it feel right?' : "Tap your pet's nose");
    this.drawNose();
  }

  back() {
    if (this.busy) return;
    if (this.original?.blob) this.scene.start('PhotoCrop', this.original);
    else this.scene.start('Start');
  }

  // --- save --------------------------------------------------------------

  async save() {
    if (!this.nose || this.busy || !this.photo) return;
    const name = cleanName(this.nameEl?.value);
    this.nameEl?.blur();
    this.setBusy(true);
    this.say('Saving…');
    let record;
    try {
      record = await dogStore.save({ name, photos: [{ blob: this.photo.blob, nose: roundNose(this.nose) }] });
    } catch (e) {
      if (!this.alive) return;
      this.setBusy(false);
      this.say(e instanceof DogLimitError || e instanceof DogSaveError ? e.message : "Couldn't save your pet on this device.");
      return;
    }
    try {
      await refreshRoster(this);
    } catch (e) {
      console.warn('Saved, but the roster could not be refreshed', e);
    }
    if (!this.alive) return;
    // Start draws the toast with Phaser Text, so a name like <b>Rex</b> stays literal.
    this.scene.start('Start', { toast: `${name} is saved on this device`, select: `user:${record.id}` });
  }

  // --- background removal (6.9) -------------------------------------------

  async toggleBackground() {
    if (this.busy || !this.sprite) return;
    if (this.undo) return this.undoBackground();
    this.setBusy(true);
    this.say('Removing the background on your device…');
    const prev = { photo: this.photo, textureKey: this.textureKey };
    let result;
    try {
      const source = this.textures.get(this.textureKey).getSourceImage();
      // The only way MediaPipe gets loaded: a separate chunk, fetched on this tap.
      const { removeBackground } = await import('../byod/removeBg.js');
      result = await withTimeout(removeBackground(source, prev.photo.width, prev.photo.height), BG_REMOVE_TIMEOUT_MS);
    } catch (e) {
      console.warn('Background removal failed', e);
      if (!this.alive) return;
      this.setBusy(false);
      this.say(e?.name === 'NoDogFoundError' ? BG_NO_DOG : BG_UNAVAILABLE);
      return;
    }
    if (!this.alive) return;
    const key = await this.loadPhoto(result.blob);
    if (!key) {
      if (this.alive) (this.setBusy(false), this.say(BG_UNAVAILABLE));
      return;
    }
    this.undo = { ...prev, box: result.box };
    this.photo = { blob: result.blob, width: result.width, height: result.height };
    if (this.nose) this.nose = noseIntoRect(this.nose, prev.photo.width, prev.photo.height, result.box);
    this.busy = false;
    this.showSprite(key);
    this.bgBtn.setLabel('Undo');
    this.say('Background removed. Not right? Tap Undo.');
  }

  undoBackground() {
    const u = this.undo;
    if (!u) return;
    const cutKey = this.textureKey;
    if (this.nose) this.nose = noseOutOfRect(this.nose, u.photo.width, u.photo.height, u.box);
    this.photo = u.photo;
    this.undo = null;
    this.showSprite(u.textureKey);
    if (this.textures.exists(cutKey)) this.textures.remove(cutKey);
    this.owned.delete(cutKey);
    this.bgBtn.setLabel(BG_LABEL);
    this.say('');
  }

  // --- dev tools ----------------------------------------------------------

  showDevPhoto(i) {
    if (i < 0 || i >= this.devKeys.length) return;
    this.devIndex = i;
    const key = this.devKeys[i];
    if (!this.textures.exists(key)) {
      this.say(`No texture "${key}"`);
      return;
    }
    if (!this.devNoses.has(key)) {
      const known = builtIn.dogs.flatMap((d) => d.photos).find((p) => p.key === key);
      this.devNoses.set(key, known ? { ...known.nose } : null);
    }
    this.nose = this.devNoses.get(key);
    if (this.nose) {
      this.r = this.nose.r;
      if (this.sliderEl) this.sliderEl.value = String(this.r);
    }
    this.showSprite(key);
    this.say(`Dev: photo ${i + 1} of ${this.devKeys.length} (${key})`);
  }

  exportDev() {
    // Photos not visited yet keep their current dogs.json nose.
    const known = (key) => builtIn.dogs.flatMap((d) => d.photos).find((p) => p.key === key)?.nose ?? null;
    const json = formatNoseExport(
      this.devKeys.map((key) => ({ key, nose: this.devNoses.has(key) ? this.devNoses.get(key) : known(key) })),
    );
    console.log(`dogs.json nose entries:\n${json}`);
    this.addDevTextarea(json);
  }

  cleanup() {
    this.alive = false;
    this.input.off('pointerdown', this.onTap, this);
    this.scale.off('resize', this.drawNose, this);
    this.input.keyboard?.enableGlobalCapture();
    this.fx?.destroy?.();
    this.fx = null;
    this.sprite = null;
    this.nameEl = this.sliderEl = this.exportEl = null;
    // Game objects (and DOM elements) go with the scene; textures are global, so drop ours.
    for (const key of this.owned) if (this.textures.exists(key)) this.textures.remove(key);
    this.owned.clear();
  }
}

function withTimeout(promise, ms) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Background removal timed out')), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}
