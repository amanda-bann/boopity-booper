// The game's look: die-cut stickers with Nunito. Amanda picked both on Dec 4, 2026,
// after trying three lo-fi directions and 13 fonts in the running game. Those
// explorations (hand-inked paper, risograph print, the other fonts, the ?ui / ?font dev
// flags) live at the local git tag ui-exploration-dec4.
import { sticker } from './sticker.js';
import { NUNITO, loadFont } from './fonts.js';

const ACTIVE = Object.freeze({ style: sticker, font: NUNITO });

/** The look the UI draws with: { style, font }. */
export const theme = () => ACTIVE;

/**
 * Called once by Boot before any text is drawn. Always resolves (true when the font
 * loaded), so a slow or missing font file never blocks the game.
 */
export function loadUiFont(baseUrl = '/') {
  return loadFont(NUNITO, baseUrl);
}
