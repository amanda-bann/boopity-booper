// Colour try-outs from Amanda's Dec 9 review, now the moon is the start screen's painting.
// Work in progress. The sign-off is picked; the page colour stays green until Amanda picks one.
//
// Sign-off: Amanda picked deep indigo (Dec 9, "looks so good"); ?signoff=plum|indigo to compare.
// Dev switch:
//   ?frame=green|rose|warm|mauve|dusk
//                               the page colour round the game on a laptop, and the
//                               Loading / "turn your phone upright" screens (green = current;
//                               Amanda: the green clashes; plum, cool lavender and indigo didn't
//                               work either, so these are warm lavenders in the moon painting's
//                               own tones, light to deep)
const params = import.meta.env?.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;

export const SIGNOFF_COLOURS = {
  plum: '#5E2741', // the title's outline plum (before Dec 9)
  indigo: '#2B2A5C', // dark indigo
  deep: '#1F1D4A', // deep indigo: Amanda's pick
};
export const SIGNOFF_COLOUR = SIGNOFF_COLOURS[params?.get('signoff')] ?? SIGNOFF_COLOURS.deep;

// bg = the page colour; ink = the Loading text and phone outline on it.
export const FRAMES = {
  green: { bg: '#1E3D17', ink: '#DBF7BE' }, // current
  rose: { bg: '#DCC0D4', ink: '#4A2540' }, // rosy lavender, light
  warm: { bg: '#C2A5C6', ink: '#3E2440' }, // warm lavender
  mauve: { bg: '#A2849C', ink: '#2E1A2E' }, // dusky mauve, like the moon painting's lower sky
  dusk: { bg: '#5E4560', ink: '#FCF1DC' }, // deep dusk mauve
};
export const FRAME = FRAMES[params?.get('frame')] ?? FRAMES.green;

/** Paint the page round the game (index.html reads --frame and --frame-ink). */
export function applyFrame(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc) return;
  doc.documentElement.style.setProperty('--frame', FRAME.bg);
  doc.documentElement.style.setProperty('--frame-ink', FRAME.ink);
}
