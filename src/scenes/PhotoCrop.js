import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, HUD_HEIGHT } from '../config.js';
import { PALETTE, hex } from '../palette.js';
import { addBackground, addButton, addTextCard, cssToGame, textStyle } from '../ui.js';
import { PET_TEXT_LABELS } from '../dev/colourLook.js';
import { addBlobTexture } from '../byod/runtime.js';
import { cropPhoto } from '../byod/photo.js';
import {
  clampRect,
  hitCorner,
  initialSquare,
  resizeSquareFromCorner,
  insideRect,
  moveRect,
  pinchRect,
  zoomRect,
} from '../byod/crop.js';

// Where the photo is shown (game px).
const AREA = { x: 40, y: HUD_HEIGHT + 90, w: GAME_WIDTH - 80, h: 720 };
const ZOOM_Y = AREA.y + AREA.h + 60;
const TAP_SLOP = 12; // game px: less movement than this is a tap, not a drag
const BUTTON_Y = GAME_HEIGHT - 110;
const HANDLE = 22; // drawn corner size, game px
let textureSeq = 0;

/**
 * Crop step. data: { blob, width, height } from processPhoto.
 * Next → 'NoseMark' { blob, width, height, original }. Cancel → 'Start'.
 */
export class PhotoCrop extends Phaser.Scene {
  constructor() {
    super('PhotoCrop');
  }

  init(data) {
    this.photo = data?.blob ? { blob: data.blob, width: data.width, height: data.height } : null;
    this.rect = null;
    this.pointers = new Map(); // pointer id -> { x, y } in photo px
    this.gesture = null;
    this.busy = false;
    this.textureKey = null;
  }

  create() {
    addBackground(this, { screen: 'pet' });
    this.events.once('shutdown', this.cleanup, this);
    if (!this.photo) {
      this.scene.start('Start');
      return;
    }
    const intro = this.add
      .text(GAME_WIDTH / 2, HUD_HEIGHT + 30, 'Fit your pet in the circle\nDrag, or tap to centre', textStyle(32, { align: 'center', lineSpacing: 4 }))
      .setOrigin(0.5);
    if (PET_TEXT_LABELS) addTextCard(this, intro, { angle: -1.5 });
    this.status = this.add.text(GAME_WIDTH / 2, AREA.y + AREA.h / 2, 'Loading…', textStyle(34)).setOrigin(0.5);
    this.overlay = this.add.graphics().setDepth(2);

    this.cancelBtn = addButton(this, 190, BUTTON_Y, 'Cancel', () => this.scene.start('Start'), {
      w: 300,
      fill: PALETTE.white,
    });
    this.nextBtn = addButton(this, 530, BUTTON_Y, 'Next', () => this.next(), { w: 300 });
    this.nextBtn.setEnabled(false);
    // Single-tap alternatives to pinch (WCAG 2.5.7).
    const zoomOpts = { w: 120, h: 96, size: 48, fill: PALETTE.white };
    this.zoomOut = addButton(this, GAME_WIDTH / 2 - 80, ZOOM_Y, '−', () => this.zoom(1 / 1.15), zoomOpts);
    this.zoomIn = addButton(this, GAME_WIDTH / 2 + 80, ZOOM_Y, '+', () => this.zoom(1.15), zoomOpts);
    this.zoomOut.setEnabled(false);
    this.zoomIn.setEnabled(false);

    const key = (this.textureKey = `byod-crop-${++textureSeq}`);
    addBlobTexture(this, key, this.photo.blob)
      .then(() => {
        // Left the scene while the photo was loading: drop the texture we just made.
        if (this.textureKey !== key) return void (this.textures.exists(key) && this.textures.remove(key));
        this.showPhoto();
      })
      .catch(() => this.textureKey === key && this.status.setText("That photo didn't work — try another"));
  }

  showPhoto() {
    const { width: w, height: h } = this.photo;
    this.fit = Math.min(AREA.w / w, AREA.h / h);
    this.left = AREA.x + (AREA.w - w * this.fit) / 2;
    this.top = AREA.y + (AREA.h - h * this.fit) / 2;
    this.image = this.add.image(this.left, this.top, this.textureKey).setOrigin(0).setScale(this.fit).setDepth(1);
    this.status.setVisible(false);
    this.rect = clampRect(initialSquare(w, h), w, h); // square: the pet becomes a round bubble
    this.draw();
    this.nextBtn.setEnabled(true);
    this.zoomOut.setEnabled(true);
    this.zoomIn.setEnabled(true);

    this.input.on('pointerdown', this.onDown, this);
    this.input.on('pointermove', this.onMove, this);
    this.input.on('pointerup', this.onUp, this);
    this.input.on('pointerupoutside', this.onUp, this);
    this.input.on('wheel', (pointer, objs, dx, dy) => this.zoom(dy > 0 ? 1 / 1.08 : 1.08));
  }

  /** Grow (factor > 1) or shrink the frame about its centre. */
  zoom(factor) {
    if (this.busy || !this.rect) return;
    this.rect = zoomRect(this.rect, factor, this.photo.width, this.photo.height);
    this.draw();
  }

  // Screen (game px) <-> photo px
  toPhoto(p) {
    return { x: (p.x - this.left) / this.fit, y: (p.y - this.top) / this.fit };
  }

  onDown(pointer, over) {
    if (this.busy || !this.rect) return;
    if (this.scene.get('Hud')?.isOver?.(pointer)) return;
    if (over?.length) return; // a button
    const p = this.toPhoto(pointer);
    this.pointers.set(pointer.id, p);
    if (this.pointers.size >= 2) {
      this.startPinch();
      return;
    }
    // Corner handles get a generous reach: at least 30 CSS px, in photo px.
    const reach = Math.max(48, 30 * cssToGame(this)) / this.fit;
    const corner = hitCorner(this.rect, p.x, p.y, reach);
    const down = { x: pointer.x, y: pointer.y };
    if (corner) this.gesture = { type: 'corner', corner, down };
    else if (insideRect(this.rect, p.x, p.y)) this.gesture = { type: 'move', last: p, down };
    else this.gesture = { type: 'tap', down }; // outside the frame: only a tap does something
  }

  startPinch() {
    const [a, b] = [...this.pointers.values()];
    this.gesture = {
      type: 'pinch',
      ids: [...this.pointers.keys()].slice(0, 2),
      start: { ...this.rect },
      dist: Math.hypot(a.x - b.x, a.y - b.y),
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    };
  }

  onMove(pointer) {
    if (!pointer.isDown || !this.pointers.has(pointer.id) || !this.gesture) return;
    const p = this.toPhoto(pointer);
    this.pointers.set(pointer.id, p);
    const { width: w, height: h } = this.photo;
    const g = this.gesture;
    if (g.down && Math.hypot(pointer.x - g.down.x, pointer.y - g.down.y) > TAP_SLOP) g.dragged = true;
    if (g.type === 'move') {
      this.rect = moveRect(this.rect, p.x - g.last.x, p.y - g.last.y, w, h);
      g.last = p;
    } else if (g.type === 'corner') {
      this.rect = resizeSquareFromCorner(this.rect, g.corner, p.x, p.y, w, h);
    } else if (g.type === 'pinch') {
      const a = this.pointers.get(g.ids[0]);
      const b = this.pointers.get(g.ids[1]);
      if (!a || !b) return;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      this.rect = pinchRect(g.start, g.dist, Math.hypot(a.x - b.x, a.y - b.y), g.mid, mid, w, h);
    }
    this.draw();
  }

  onUp(pointer) {
    if (!this.pointers.delete(pointer.id)) return;
    const g = this.gesture;
    if (g && g.down && !g.dragged && g.type !== 'pinch' && this.pointers.size === 0) {
      // A tap: centre the frame on that point (no dragging needed).
      const p = this.toPhoto(pointer);
      const { width: w, height: h } = this.photo;
      this.rect = moveRect(this.rect, p.x - (this.rect.x + this.rect.w / 2), p.y - (this.rect.y + this.rect.h / 2), w, h);
      this.draw();
      this.gesture = null;
      return;
    }
    if (this.pointers.size >= 2) this.startPinch();
    else if (this.pointers.size === 1) {
      // One finger left after a pinch: carry on as a drag from where it is.
      const [last] = this.pointers.values();
      this.gesture = { type: 'move', last };
    } else this.gesture = null;
  }

  draw() {
    const g = this.overlay.clear();
    const s = this.fit;
    const r = { x: this.left + this.rect.x * s, y: this.top + this.rect.y * s, w: this.rect.w * s, h: this.rect.h * s };
    const img = { x: this.left, y: this.top, w: this.photo.width * s, h: this.photo.height * s };
    // Dim everything outside the circle: around the square, then its four corners.
    g.fillStyle(0x000000, 0.55);
    g.fillRect(img.x, img.y, img.w, r.y - img.y);
    g.fillRect(img.x, r.y + r.h, img.w, img.y + img.h - (r.y + r.h));
    g.fillRect(img.x, r.y, r.x - img.x, r.h);
    g.fillRect(r.x + r.w, r.y, img.x + img.w - (r.x + r.w), r.h);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const rad = r.w / 2;
    for (const [qx, qy, a0] of [[r.x, r.y, Math.PI], [r.x + r.w, r.y, Math.PI * 1.5], [r.x + r.w, r.y + r.h, 0], [r.x, r.y + r.h, Math.PI / 2]]) {
      const pts = [{ x: qx, y: qy }];
      for (let i = 0; i <= 16; i++) {
        const a = a0 + (i / 16) * (Math.PI / 2);
        pts.push({ x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a) });
      }
      g.fillPoints(pts, true);
    }
    // The circle: what you see is the bubble you'll boop. A faint square shows the handles' box.
    g.lineStyle(2, 0xffffff, 0.35);
    g.strokeRect(r.x, r.y, r.w, r.h);
    g.lineStyle(4, 0xffffff, 1);
    g.strokeCircle(cx, cy, rad);
    // Corner handles: thick L shapes.
    g.lineStyle(10, hex(PALETTE.button), 1);
    const L = Math.min(HANDLE * 2, r.w / 2, r.h / 2);
    for (const [cx, cy, dx, dy] of [
      [r.x, r.y, 1, 1],
      [r.x + r.w, r.y, -1, 1],
      [r.x, r.y + r.h, 1, -1],
      [r.x + r.w, r.y + r.h, -1, -1],
    ]) {
      g.lineBetween(cx, cy, cx + dx * L, cy);
      g.lineBetween(cx, cy, cx, cy + dy * L);
    }
  }

  async next() {
    if (this.busy || !this.rect) return;
    this.busy = true;
    [this.nextBtn, this.cancelBtn, this.zoomIn, this.zoomOut].forEach((b) => b.setEnabled(false));
    try {
      const source = this.textures.get(this.textureKey).getSourceImage();
      const cropped = await cropPhoto(source, this.photo.width, this.photo.height, this.rect);
      // `original` lets NoseMark's Back button return here; it is the cleaned photo, not the File.
      this.scene.start('NoseMark', { ...cropped, original: this.photo });
    } catch (e) {
      console.warn('Crop failed', e);
      this.busy = false;
      [this.nextBtn, this.cancelBtn, this.zoomIn, this.zoomOut].forEach((b) => b.setEnabled(true));
      this.status
        .setText("Couldn't crop that photo — try again")
        .setPosition(GAME_WIDTH / 2, ZOOM_Y + 70)
        .setVisible(true)
        .setDepth(3);
    }
  }

  cleanup() {
    this.input.off('pointerdown', this.onDown, this);
    this.input.off('pointermove', this.onMove, this);
    this.input.off('pointerup', this.onUp, this);
    this.input.off('pointerupoutside', this.onUp, this);
    this.input.off('wheel');
    this.pointers.clear();
    // The image game object is destroyed with the scene; drop its texture too.
    if (this.textureKey && this.textures.exists(this.textureKey)) this.textures.remove(this.textureKey);
    this.textureKey = null;
  }
}
