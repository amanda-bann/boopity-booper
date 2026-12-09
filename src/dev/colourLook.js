// Colour try-outs from Amanda's Dec 9 review, now the moon is the start screen's painting.
// Picked Dec 9: deep indigo sign-off, rosy lavender page ("more lofi"). Switches stay to compare.
//
// Sign-off: Amanda picked deep indigo (Dec 9, "looks so good"); ?signoff=plum|indigo to compare.
// Dev switch:
//   ?frame=green|rose|warm|mauve|dusk|cream
//                               the page colour round the game on a laptop, and the
//                               Loading / "turn your phone upright" screens. Rose is the pick;
//                               green clashed; plum, cool lavender and indigo didn't work.
const params = import.meta.env?.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;

export const SIGNOFF_COLOURS = {
  plum: '#5E2741', // the title's outline plum (before Dec 9)
  indigo: '#2B2A5C', // dark indigo
  deep: '#1F1D4A', // deep indigo: Amanda's pick
};
export const SIGNOFF_COLOUR = SIGNOFF_COLOURS[params?.get('signoff')] ?? SIGNOFF_COLOURS.deep;

// bg = the page colour; ink = the Loading text and phone outline on it.
export const FRAMES = {
  green: { bg: '#1E3D17', ink: '#DBF7BE' }, // before Dec 9 (Amanda: it clashes)
  rose: { bg: '#DCC0D4', ink: '#4A2540' }, // rosy lavender: Amanda's pick (Dec 9); index.html matches
  warm: { bg: '#C2A5C6', ink: '#3E2440' }, // warm lavender
  mauve: { bg: '#A2849C', ink: '#2E1A2E' }, // dusky mauve, like the moon painting's lower sky
  dusk: { bg: '#5E4560', ink: '#FCF1DC' }, // deep dusk mauve
  cream: { bg: '#FCF1DC', ink: '#1F1D4A' }, // the stickers' and title's cream, deep indigo text (Amanda asked, Dec 9)
};
export const FRAME = FRAMES[params?.get('frame')] ?? FRAMES.rose;

/** Paint the page round the game (index.html reads --frame and --frame-ink). */
export function applyFrame(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc) return;
  doc.documentElement.style.setProperty('--frame', FRAME.bg);
  doc.documentElement.style.setProperty('--frame-ink', FRAME.ink);
}

// Text on the add-your-pet screens (Dec 9): her duskier pet painting made the dark text hard to
// read (about 2:1 at the top). Each line sits on a cream sticker card (Amanda: "look good, keep
// them"); ?pettext=plain shows it without, to compare.
export const PET_TEXT_LABELS = params?.get('pettext') !== 'plain';
