import { DEFAULT_DOG_NAME, NAME_MAX_CHARS } from '../config.js';

// Control characters (C0, DEL and C1) plus the bidi controls that can reorder how text is
// shown (ALM, LRM, RLM, LRE..RLO, LRI..PDI). ZWJ (U+200D) is kept so emoji like 🐕‍🦺 survive.
const UNSAFE = /[\p{Cc}؜‎‏‪-‮⁦-⁩]/gu;

/** Split into user-perceived characters (graphemes) where the browser can, else code points. */
function chars(s) {
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s), (x) => x.segment);
  }
  return Array.from(s);
}

/**
 * Clean a player-typed dog name: drop control and bidi characters, collapse whitespace,
 * trim, and cap at NAME_MAX_CHARS characters (by grapheme, so emoji and accented letters
 * are never cut in half). The result is only ever drawn as plain text (Phaser Text).
 */
export function cleanName(raw) {
  const s = String(raw ?? '')
    .replace(UNSAFE, '')
    .replace(/\s+/g, ' ')
    .trim();
  const capped = chars(s).slice(0, NAME_MAX_CHARS).join('').trim();
  return capped || DEFAULT_DOG_NAME;
}
