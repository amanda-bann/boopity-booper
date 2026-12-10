import Phaser from 'phaser';
import { addTagline, TAGLINE_PLUM } from '../theme/tagline.js';
import { addFireflies } from '../fx/fireflies.js';
import { softenDog } from '../dev/warmLook.js';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  TEK_POPUP_MS,
  MAX_PLAYER_DOGS,
  STORAGE_DOG,
  UI_SIDE_MARGIN,
  UI_LOGO_TOP,
  UI_LOGO_MAX_H,
  UI_LOGO_MIN_H,
  UI_LOGO_COMPACT_TOP,
  UI_LOGO_COMPACT_MAX_W,
  UI_MIN_TAP_CSS,
  UI_CHECK_R,
  UI_ERROR_TOAST_MS,
  UI_MUTE_SIZE,
  UI_MUTE_MARGIN,
  UI_TEK_MAX_W,
  UI_TEK_MAX_H,
  UI_TEK_MIN_H,
  UI_BUBBLE_LINES,
  UI_BUBBLE_FONT,
  UI_BUBBLE_PAD,
  UI_BUBBLE_TAIL,
  UI_TEK_POP_IN_MS,
  UI_TEK_POP_OUT_MS,
  UI_TEK_MIN_MOVE,
  UI_TEK_OVERSHOOT,
  UI_AREA_GAP,
  UI_CHIP_GAP,
  UI_PICKER_TITLE,
  UI_PICKER_TITLE_FONT,
  UI_REMOVE_W,
  UI_FOOTER_TEXT,
  UI_FOOTER_FONT,
  UI_BOTTOM_MARGIN,
  UI_RELEASE_DATE,
  UI_VERSION_FONT,
  CHILL_ENABLED,
  LAMP_ENABLED,
  STORAGE_MODE,
  UI_MODE_LABELS,
  tagLook,
} from '../config.js';
import { resolveMode, availableModes } from '../logic/chill.js';
import { PALETTE } from '../palette.js';
import { theme } from '../theme/index.js';
import { hashString } from '../theme/shapes.js';
import { addBackground, addButton, textStyle, toast, storage, prefersReducedMotion, cssToGame } from '../ui.js';
import { RANDOM } from '../data/roster.js';
import { dogStore, refreshRoster } from '../byod/runtime.js';
import { openPhotoPicker } from '../byod/addDog.js';
import {
  pickSpot,
  wrapRows,
  fitScale,
  rectsOverlap,
  rectInside,
  minTapGamePx,
  truncateToWidth,
  logoLayout,
  modeTagWidth,
} from '../logic/ui-layout.js';
import {
  resolveSelection,
  canAddDog,
  storeIdFromDogId,
  findHost,
  openingSelection,
  pickerChips,
  bubbleLine,
  takeOnceData,
} from '../logic/ui-screens.js';

const MODE_SCENES = { sprint: 'Sprint', chill: 'Chill', lamp: 'Lamp' };
const CONTENT_W = GAME_WIDTH - UI_SIDE_MARGIN * 2;

// Start: logo, Tek popping up to invite play (tap her to start), and the dog picker.
// Data (optional): { toast, select }.
export class Start extends Phaser.Scene {
  constructor() {
    super('Start');
  }

  create() {
    const data = takeOnceData(this.sys.settings); // one-time: Phaser would hand it back on every later visit
    this.reduced = prefersReducedMotion();
    this.busy = false;
    this.pickerObjects = [];
    this.tek = null;
    this.tekActive = false;
    this.lastSpot = null;
    this.popTimer = null;

    addBackground(this, { screen: 'start' });
    addFireflies(this);
    this.roster = this.registry.get('roster') || [];

    // Opening the game selects their newest pet, else Tek (Amanda, Dec 9); after that, coming
    // back Home keeps whatever was picked.
    const opening = !this.registry.get('startOpened');
    this.registry.set('startOpened', true);
    this.selection = opening ? openingSelection(this.roster) : resolveSelection(storage.get(STORAGE_DOG), this.roster);
    if (data.select && this.roster.some((d) => d.id === data.select)) this.selection = data.select;
    storage.set(STORAGE_DOG, this.selection);
    this.mode = resolveMode(storage.get(STORAGE_MODE), { chill: CHILL_ENABLED, lamp: LAMP_ENABLED });

    this.buildLogo();
    this.buildPicker();
    this.startTek();

    if (data.toast) toast(this, String(data.toast));
    this.scene.bringToTop('Hud');
  }

  // ---- Logo -------------------------------------------------------------

  buildLogo() {
    this.logo = this.textures.exists('logo')
      ? this.add.image(GAME_WIDTH / 2, UI_LOGO_TOP, 'logo').setOrigin(0.5, 0)
      : this.add.text(GAME_WIDTH / 2, UI_LOGO_TOP, 'Boopity Booper', textStyle(72)).setOrigin(0.5, 0);
  }

  /** Room Tek and her bubble need at their smallest. */
  minTekArea() {
    const bh = (this.bubbleText ? this.bubbleText.height : UI_BUBBLE_FONT * 1.3) + UI_BUBBLE_PAD * 2;
    return bh + UI_BUBBLE_TAIL + UI_TEK_MIN_H + UI_AREA_GAP * 2;
  }

  /** Fit the whole logo; it shrinks (and moves up beside the mute button) only if the picker needs the room. */
  fitLogo() {
    const l = logoLayout({
      bottomLimit: this.pickerRect.y - this.minTekArea(),
      aspect: this.logo.width / this.logo.height,
      top: UI_LOGO_TOP,
      maxH: UI_LOGO_MAX_H,
      minH: UI_LOGO_MIN_H,
      compactTop: UI_LOGO_COMPACT_TOP,
      compactMaxW: UI_LOGO_COMPACT_MAX_W,
      contentW: CONTENT_W,
    });
    this.logo.setY(l.top).setScale(fitScale(this.logo.width, this.logo.height, l.maxW, l.maxH));
    // Everything from the top of the screen to the logo's bottom (the mute button lives here too).
    this.logoRect = { x: 0, y: 0, w: GAME_WIDTH, h: Math.max(l.top + this.logo.displayHeight, UI_MUTE_MARGIN + UI_MUTE_SIZE) };
  }

  // ---- Dog picker -------------------------------------------------------

  select(id) {
    this.selection = id;
    storage.set(STORAGE_DOG, id);
    this.buildPicker();
    // The selected dog pops up (Random: a different dog each time), so you see who you'll play.
    this.stopTek();
    this.startTek();
  }

  buildPicker() {
    for (const o of this.pickerObjects) o.destroy();
    this.pickerObjects = [];
    const keep = (o) => (this.pickerObjects.push(o), o);
    const c2g = cssToGame(this);
    // hitH: the tap area (never under UI_MIN_TAP_CSS). chipH: the tag as drawn (can be smaller).
    const look = tagLook();
    const hitH = minTapGamePx(look.h, c2g, UI_MIN_TAP_CSS);
    const chipH = look.h;
    const rowGap = Math.max(UI_CHIP_GAP, hitH - chipH);
    const removeH = look.h; // addButton keeps its own tap area of at least UI_MIN_TAP_CSS

    // Built bottom-up so the picker always fits on screen without scrolling.
    const alignX = GAME_WIDTH / 2;
    // The studio sign-off sits at the very bottom; the footer line goes just above it.
    const tagline = addTagline(this, GAME_HEIGHT - UI_BOTTOM_MARGIN, textStyle);
    tagline.objects.forEach(keep);
    // Version and release date, bottom right, beside the sign-off.
    keep(
      this.add
        .text(GAME_WIDTH - UI_SIDE_MARGIN, GAME_HEIGHT - UI_BOTTOM_MARGIN, `v${__APP_VERSION__}\n${UI_RELEASE_DATE}`, textStyle(UI_VERSION_FONT, {
          fontStyle: 'normal',
          color: TAGLINE_PLUM,
          align: 'right',
        }))
        .setOrigin(1, 1),
    );
    const footer = keep(
      this.add
        .text(alignX, tagline.top - 6, UI_FOOTER_TEXT, textStyle(UI_FOOTER_FONT, {
          fontStyle: 'normal',
          align: 'center',
          wordWrap: { width: CONTENT_W },
        }))
        .setOrigin(0.5, 1),
    );
    const removeCy = footer.y - footer.height - rowGap - removeH / 2;

    // Remove button (space is always reserved so the layout doesn't jump).
    const selected = this.roster.find((d) => d.id === this.selection);
    if (selected && selected.source === 'device') {
      const btn = addButton(this, GAME_WIDTH / 2, removeCy, `Remove ${selected.name}`, () => this.removeDog(selected), {
        w: UI_REMOVE_W,
        h: removeH,
        fill: PALETTE.white,
        size: look.font,
      });
      const maxText = UI_REMOVE_W - look.pad * 2;
      btn.setLabel(truncateToWidth(`Remove ${selected.name}`, maxText, (t) => btn.text.setText(t).width));
      keep(btn);
    }

    // Chip labels are truncated (never scaled) so two always fit in a row.
    const chips = pickerChips(this.roster);
    const maxLabel = Math.floor((CONTENT_W - UI_CHIP_GAP) / 2) - look.pad * 2;
    const labels = chips.map((c) => {
      const t = keep(this.add.text(0, 0, c.label, textStyle(look.font, { align: 'center' })).setOrigin(0.5).setDepth(1));
      t.setText(truncateToWidth(c.label, maxLabel, (s) => t.setText(s).width));
      return t;
    });
    const widths = labels.map((t) => Math.max(chipH * 1.4, hitH, t.width + look.pad * 2));

    const chipsBottom = removeCy - removeH / 2 - rowGap;
    const probe = wrapRows(widths, { maxWidth: CONTENT_W, rowHeight: chipH, gap: UI_CHIP_GAP, rowGap });
    const chipsTop = chipsBottom - probe.height;
    const { positions } = wrapRows(widths, {
      maxWidth: CONTENT_W,
      rowHeight: chipH,
      gap: UI_CHIP_GAP,
      rowGap,
      x: UI_SIDE_MARGIN,
      y: chipsTop,
    });

    const { style } = theme();
    chips.forEach((chip, i) => {
      const p = positions[i];
      const on = chip.kind !== 'add' && chip.id === this.selection;
      const fill = chip.kind === 'add' ? (PALETTE.addTag ?? PALETTE.button) : on ? PALETTE.accentSoft : PALETTE.white;
      const g = keep(this.add.graphics());
      // Drawn by the theme. Selected chips never rely on colour alone (outline + check badge).
      const drawn = style.drawChip(this, g, { x: p.x, y: p.y, w: p.w, h: p.h, fill, on, kind: chip.kind, seed: hashString(chip.label) }, keep);
      labels[i].setPosition(p.x + p.w / 2 + (drawn.labelDx ?? 0), p.y + p.h / 2);
      if (drawn.labelAngle) labels[i].setAngle(drawn.labelAngle);
      // The tap area keeps its full height, reaching into the gap above and below a small tag.
      const zone = keep(this.add.zone(p.x + p.w / 2, p.y + p.h / 2, p.w, hitH).setInteractive({ useHandCursor: true }));
      zone.on('pointerup', () => this.onChip(chip));
    });

    const title = keep(
      this.add
        .text(alignX, chipsTop - UI_CHIP_GAP, UI_PICKER_TITLE, textStyle(UI_PICKER_TITLE_FONT))
        .setOrigin(0.5, 1),
    );
    let top = title.y - title.height;
    if (CHILL_ENABLED || LAMP_ENABLED) top = this.buildModeSwitch(top - rowGap, { chipH, hitH, look }, keep);
    this.pickerRect = { x: 0, y: top, w: GAME_WIDTH, h: GAME_HEIGHT - top };
    this.fitLogo();

    // If the picker grew into Tek's current spot, move her now.
    if (this.tek && this.tekRect && !this.spotIsClear(this.tekRect)) this.popIn();
  }

  /**
   * The Sprint | Chill | Lamp switch, tags side by side (Lamp only when on), bottom edge at `bottom`.
   * The chosen one looks like a chosen dog (outline + tick, not colour alone). Returns its top.
   */
  buildModeSwitch(bottom, { chipH, hitH, look }, keep) {
    const { style } = theme();
    const modes = availableModes({ chill: CHILL_ENABLED, lamp: LAMP_ENABLED });
    const labels = modes.map((m) => keep(this.add.text(0, 0, UI_MODE_LABELS[m], textStyle(look.font, { align: 'center' })).setOrigin(0.5).setDepth(1)));
    const w = modeTagWidth(labels.map((t) => t.width), hitH, look.pad);
    const x0 = (GAME_WIDTH - (modes.length * w + (modes.length - 1) * UI_CHIP_GAP)) / 2;
    const y = bottom - chipH;
    modes.forEach((m, i) => {
      const x = x0 + i * (w + UI_CHIP_GAP);
      const on = this.mode === m;
      const g = keep(this.add.graphics());
      const drawn = style.drawChip(this, g, { x, y, w, h: chipH, fill: on ? PALETTE.accentSoft : PALETTE.white, on, kind: 'mode', seed: hashString(`mode-${m}`) }, keep);
      labels[i].setPosition(x + w / 2 + (drawn.labelDx ?? 0), y + chipH / 2);
      if (drawn.labelAngle) labels[i].setAngle(drawn.labelAngle);
      const zone = keep(this.add.zone(x + w / 2, y + chipH / 2, w, hitH).setInteractive({ useHandCursor: true }));
      zone.on('pointerup', () => {
        if (this.busy || this.mode === m) return;
        this.mode = m;
        storage.set(STORAGE_MODE, m);
        this.buildPicker();
      });
    });
    return y;
  }

  onChip(chip) {
    if (this.busy) return;
    if (chip.kind !== 'add') {
      if (chip.id !== this.selection) this.select(chip.id);
      return;
    }
    if (!canAddDog(this.roster, MAX_PLAYER_DOGS)) {
      toast(this, `You have ${MAX_PLAYER_DOGS} pets saved. Remove one first.`, UI_ERROR_TOAST_MS);
      return;
    }
    // Must stay synchronous inside the tap handler (iOS only opens the file picker on a user gesture).
    openPhotoPicker(this, {
      onError: (msg) => toast(this, msg, UI_ERROR_TOAST_MS),
      // While the photo decodes, ignore picker and Tek taps.
      onBusy: (on) => {
        if (this.sys.isActive()) this.busy = on;
      },
    });
  }

  async removeDog(dog) {
    if (this.busy) return;
    if (!window.confirm(`Remove ${dog.name} from this device?`)) return;
    this.busy = true;
    // If this pet is the one popping up, take it down first: refreshRoster deletes its
    // picture, and drawing a deleted picture stopped the whole game (Amanda, Dec 6: Miette).
    const hosting = this.host?.id === dog.id;
    if (hosting) this.stopTek();
    try {
      await dogStore.remove(storeIdFromDogId(dog.id));
      this.roster = await refreshRoster(this);
      if (!this.sys.isActive()) return;
      this.select(openingSelection(this.roster)); // their newest remaining pet, else Tek (also the new host)
      toast(this, `${dog.name} was removed`);
    } catch (e) {
      console.warn('Could not remove the pet', e);
      if (!this.sys.isActive()) return;
      if (hosting && !this.tek) this.startTek();
      toast(this, 'Could not remove that pet. Try again.', UI_ERROR_TOAST_MS);
    } finally {
      this.busy = false;
    }
  }

  // ---- Tek pop-ups ------------------------------------------------------

  /** Take the pop-up host (Tek or the player's pet) off the screen for good. */
  stopTek() {
    this.popTimer?.remove();
    this.popTimer = null;
    if (this.tek) {
      this.tweens.killTweensOf(this.tek);
      this.tek.destroy();
    }
    this.tek = this.tekImage = this.bubble = this.bubbleText = this.host = this.tekRect = null;
    this.tekActive = false;
  }

  startTek() {
    this.host = findHost(this.roster, this.selection);
    if (!this.host) return;

    const bubbleText = this.add
      .text(0, 0, bubbleLine(UI_BUBBLE_LINES, 0), textStyle(UI_BUBBLE_FONT, { align: 'center', wordWrap: { width: CONTENT_W - UI_BUBBLE_PAD * 2 } }))
      .setOrigin(0.5);
    this.bubbleText = bubbleText;
    this.bubble = this.add.graphics();
    this.tekImage = softenDog(this.add.image(0, 0, this.host.photos[0].key).setOrigin(0.5, 1));
    this.tek = this.add.container(0, 0, [this.bubble, bubbleText, this.tekImage]).setVisible(false);

    this.tekImage.setInteractive({ useHandCursor: true });
    this.tekImage.on('pointerup', () => {
      if (!this.tekActive || this.busy) return;
      this.tekActive = false;
      this.scene.start(MODE_SCENES[this.mode] ?? 'Sprint', { selection: this.selection });
    });

    this.photoIndex = Math.floor(Math.random() * this.host.photos.length);
    this.popCount = 0; // which bubble line: the first pop-up says how to play
    this.popIn();
  }

  /** The free area between the logo and the picker. */
  tekBounds() {
    const top = this.logoRect.y + this.logoRect.h + UI_AREA_GAP;
    const bottom = this.pickerRect.y - UI_AREA_GAP;
    return { x: UI_SIDE_MARGIN, y: top, w: CONTENT_W, h: Math.max(0, bottom - top) };
  }

  spotIsClear(rect) {
    const screen = { x: 0, y: 0, w: GAME_WIDTH, h: GAME_HEIGHT };
    return rectInside(rect, screen) && !rectsOverlap(rect, this.logoRect) && !rectsOverlap(rect, this.pickerRect);
  }

  /** Size Tek and the bubble to fit the free area; returns the box size { w, h }. */
  layoutTek() {
    const bounds = this.tekBounds();
    if (this.selection === RANDOM && this.popCount > 0) {
      // Random: a random dog each pop-up, from everyone (repeats allowed).
      this.host = findHost(this.roster, RANDOM);
      this.photoIndex = Math.floor(Math.random() * this.host.photos.length);
    }
    const photos = this.host.photos;
    this.photoIndex = (this.photoIndex + 1) % photos.length;
    this.tekImage.setTexture(photos[this.photoIndex].key).setScale(1);
    this.bubbleText.setText(bubbleLine(UI_BUBBLE_LINES, this.popCount++));

    const bw = this.bubbleText.width + UI_BUBBLE_PAD * 2;
    const bh = this.bubbleText.height + UI_BUBBLE_PAD * 2;
    const maxTekH = Phaser.Math.Clamp(Math.floor(bounds.h / (1 + this.overshoot())) - bh - UI_BUBBLE_TAIL - 4, UI_TEK_MIN_H, UI_TEK_MAX_H);
    this.tekImage.setScale(fitScale(this.tekImage.width, this.tekImage.height, UI_TEK_MAX_W, maxTekH));
    const th = this.tekImage.displayHeight;

    // Container origin = bottom centre of Tek, so she pops up out of the ground.
    const bubbleBottom = -th - UI_BUBBLE_TAIL;
    this.bubbleText.setPosition(0, bubbleBottom - bh / 2);
    theme().style.drawBubble(this.bubble.clear(), { bw, bh, bottom: bubbleBottom, tail: UI_BUBBLE_TAIL });

    return { w: Math.ceil(Math.max(bw, this.tekImage.displayWidth)), h: Math.ceil(bh + UI_BUBBLE_TAIL + th) };
  }

  /** How far past full size the pop-in goes (none under reduced motion). */
  overshoot() {
    return this.reduced ? 0 : UI_TEK_OVERSHOOT;
  }

  popIn() {
    if (!this.tek) return;
    this.popTimer?.remove();
    this.tweens.killTweensOf(this.tek);

    const art = this.layoutTek();
    // Back.Out overshoots past scale 1, growing up and out from the bottom centre:
    // reserve that room so even the overshoot never touches the logo or picker.
    const grow = 1 + this.overshoot();
    const size = { w: Math.ceil(art.w * grow), h: Math.ceil(art.h * grow) };
    const bounds = this.tekBounds();
    let spot = pickSpot({
      bounds,
      size,
      avoid: [this.logoRect, this.pickerRect],
      last: this.lastSpot,
      minMove: UI_TEK_MIN_MOVE,
    });
    // Not enough room (very small area): centre her in what space there is.
    if (!spot) spot = { x: Math.round(bounds.x + (bounds.w - size.w) / 2), y: bounds.y };
    this.lastSpot = spot;
    this.tekRect = { ...spot, ...size };
    this.tek.setPosition(spot.x + size.w / 2, spot.y + size.h).setVisible(true);

    this.tekActive = true;
    if (this.reduced) {
      this.tek.setScale(1).setAlpha(0);
      this.tweens.add({ targets: this.tek, alpha: 1, duration: UI_TEK_POP_IN_MS });
    } else {
      this.tek.setAlpha(1).setScale(0);
      this.tweens.add({ targets: this.tek, scale: 1, duration: UI_TEK_POP_IN_MS, ease: 'Back.Out' });
    }
    this.popTimer = this.time.delayedCall(UI_TEK_POP_IN_MS + TEK_POPUP_MS, () => this.popOut());
  }

  popOut() {
    this.tekActive = false;
    const done = () => {
      this.tek.setVisible(false);
      this.popTimer = this.time.delayedCall(120, () => this.popIn());
    };
    if (this.reduced) {
      this.tweens.add({ targets: this.tek, alpha: 0, duration: UI_TEK_POP_OUT_MS, onComplete: done });
    } else {
      this.tweens.add({ targets: this.tek, scale: 0, duration: UI_TEK_POP_OUT_MS, ease: 'Back.In', onComplete: done });
    }
  }
}
