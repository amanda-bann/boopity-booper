// The "warm, glowy" look from Amanda's visual style handoff
// (aesthetics/boopity-boopers-visual-style-handoff.md, Dec 6, 2026). Work in progress.
//
// Amanda's current picks (Dec 6): cream 2 (#FCF1DC) instead of pure white, including the
// title's die-cut edge; soft 3 (warm glow on the dogs, no shadow); "achoo!" stays Nunito
// (the brush-script fonts were tried and dropped).
//
// Dev switches to compare against the current picks:
//   ?cream=0..3   0 = the old pure white, 1 = lighter cream, 2 = current, 3 = deeper parchment
//   ?soft=0..3    0 = no FX, 1 = handoff's glow + shadow, 2 = gentler shadow, 3 = current (glow only)
const params = import.meta.env?.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;

export const CREAMS = { 0: '#FFFFFF', 1: '#FFF9EE', 2: '#FCF1DC', 3: '#F7E7C9' };
const creamKey = params?.get('cream');
export const DEV_CREAM = (creamKey && CREAMS[creamKey]) || null;
// The title has the edge baked into the PNG, so a cream preview loads its matching title.
export const DEV_TITLE = creamKey === '0' ? '5' : creamKey && CREAMS[creamKey] ? `cream-${creamKey}` : null;

const SOFT_LEVELS = {
  0: null,
  1: { glow: 4, shadow: [0, 6, 0.06, 1, 0x3a2a4a, 6, 0.5] }, // handoff's starting values
  2: { glow: 2, shadow: [0, 2, 0.1, 0.7, 0x3a2a4a, 6, 0.25] }, // gentler shadow
  3: { glow: 2.5, shadow: null }, // warm glow only: Amanda's pick
};
const softKey = params?.get('soft');
export const SOFT = softKey != null && softKey in SOFT_LEVELS ? SOFT_LEVELS[softKey] : SOFT_LEVELS[3];

/**
 * Soften a dog: a warm gold edge glow and a gentle colour grade (a bit less saturation
 * and contrast). Visual only: preFX draws around the texture, so the sprite's size,
 * origin and nose hitbox don't change. WebGL only: on Canvas, preFX is null and the
 * dog is left as it is.
 */
export function softenDog(sprite) {
  if (!SOFT || !sprite?.preFX) return sprite;
  sprite.preFX.padding = 24; // room for the glow so it isn't clipped
  sprite.preFX.addGlow(0xffd98c, SOFT.glow, 0, false, 0.1, 16);
  if (SOFT.shadow) sprite.preFX.addShadow(...SOFT.shadow); // dusky plum, not black
  const cm = sprite.preFX.addColorMatrix();
  cm.saturate(-0.15);
  cm.contrast(-0.1, true);
  return sprite;
}

// ---- Handoff task 2: softer boop effects. Amanda's picks (Dec 6): hearts 2, words 2 ----
//   ?hearts=0..2  0 = current (quick pop), 1 = soft (pinks and golds that float up, swell
//                 and fade), 2 = soft + glowing (additive blend)
//   ?words=0..2   0 = current, 1 = cream letters with a coral edge and a soft plum glow,
//                 2 = current colours with a soft warm glow; both float more gently
const pick = (key, levels, fallback) => {
  const q = params?.get(key);
  return q != null && q in levels ? levels[q] : levels[fallback];
};

export const HEART_LOOKS = {
  0: null,
  1: { blend: 'NORMAL' },
  2: { blend: 'ADD' },
};
export const HEARTS = pick('hearts', HEART_LOOKS, 2);

export const WORD_LOOKS = {
  0: null,
  1: { fill: '#FCF1DC', stroke: '#E8836B', strokeW: 14, shadow: 'rgba(110, 50, 90, 0.55)', sneezeFill: '#FCF1DC', sneezeStroke: '#EF7340' },
  2: { fill: null, stroke: null, shadow: 'rgba(255, 200, 120, 0.9)', sneezeFill: null, sneezeStroke: null },
};
export const WORDS = pick('words', WORD_LOOKS, 2);
