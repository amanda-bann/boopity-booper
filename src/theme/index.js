// UI theme switch: which look (style) and which font the UI draws with.
//
// Dev only, for Amanda to compare directions in the running game:
//   ?ui=1  hand-inked paper     ?ui=2  risograph print     ?ui=3  die-cut sticker
//   ?font=a Shantell Sans  b Bricolage Grotesque  c Young Serif  d Mali  e Fredoka  f Baloo 2
//         g Nunito  h Sniglet  i Grandstander  j Chewy  k Lilita One  l Gluten  m Rubik  system = current font
// Flags combine (?ui=2&font=c). ?ui alone uses that direction's suggested font.
// No flag, an unknown flag, a production build, or no `location` (tests) = style 0, the
// current look, exactly as before.
//
// Styles 1-3 are loaded with import() behind import.meta.env.DEV, so a production build
// drops them entirely. Font files load only when asked for, so the first load does not grow.
import { classic } from './classic.js';

export const UI_STYLE_IDS = [0, 1, 2, 3];
export const FONT_KEYS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm'];

/** Pure: read ?ui and ?font. dev=false (production) always gives the default. */
export function parseThemeFlags(search, { dev = true } = {}) {
  const none = { ui: 0, font: null };
  if (!dev || typeof search !== 'string') return none;
  const p = new URLSearchParams(search);
  const ui = Number.parseInt(p.get('ui') ?? '', 10);
  const f = (p.get('font') ?? '').trim().toLowerCase();
  return {
    ui: UI_STYLE_IDS.includes(ui) ? ui : 0,
    font: FONT_KEYS.includes(f) || f === 'system' ? f : null,
  };
}

/** Pure: which font key a style + flags end up with (null = the current system font). */
export function resolveFontKey(flags, style) {
  if (flags.font === 'system') return null;
  return flags.font ?? style?.fontKey ?? null;
}

const DEFAULT = Object.freeze({ style: classic, font: null, flags: { ui: 0, font: null } });
let active = DEFAULT;

/** The active { style, font }. Always the classic look until initTheme() picks another. */
export const theme = () => active;

/** The flags for this page: only in a dev build, and only where `location` exists. */
export function pageFlags() {
  const dev = !!import.meta.env?.DEV;
  if (!dev || typeof location === 'undefined') return DEFAULT.flags;
  return parseThemeFlags(location.search, { dev });
}

/**
 * Called once by Boot before any text is drawn. Returns null when there is nothing to
 * do (no flags: Boot carries on synchronously, as before), otherwise a promise that
 * resolves once the style module and font files are ready.
 */
export function initTheme() {
  if (!import.meta.env?.DEV) return null;
  const flags = pageFlags();
  if (flags.ui === 0 && !flags.font) return null;
  return (async () => {
    const loaders = {
      0: async () => classic,
      1: async () => (await import('./ink.js')).ink,
      2: async () => (await import('./riso.js')).riso,
      3: async () => (await import('./sticker.js')).sticker,
    };
    const style = await loaders[flags.ui]();
    const key = resolveFontKey(flags, style);
    let font = null;
    if (key) {
      const { FONTS, loadFont } = await import('./fonts.js');
      font = FONTS[key];
      await loadFont(font, import.meta.env.BASE_URL);
    }
    active = { style, font, flags };
    console.info(`[dev] UI style ${style.id} "${style.name}", font ${font ? font.name : 'system'}`);
    return active;
  })();
}

/** Tests only: set or reset the active theme. */
export function setThemeForTest(next) {
  active = next ? { flags: DEFAULT.flags, font: null, ...next } : DEFAULT;
}
