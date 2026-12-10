// Colour try-outs from Amanda's Dec 9 review, now the moon is the start screen's painting.
// Picked Dec 9: deep indigo sign-off, rosy lavender page ("more lofi"). Switches stay to compare.
//
// Sign-off: Amanda picked deep indigo (Dec 9, "looks so good"); ?signoff=plum|indigo to compare.
// Dev switch:
//   ?frame=green|rose|warm|mauve|dusk|cream|slate|darkslate|indigo|black
//                               the page colour round the game on a laptop, and the
//                               Loading / "turn your phone upright" screens. Black is the pick (Dec 9, was rose);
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
  rose: { bg: '#DCC0D4', ink: '#4A2540' }, // rosy lavender (Dec 9, before black)
  warm: { bg: '#C2A5C6', ink: '#3E2440' }, // warm lavender
  mauve: { bg: '#A2849C', ink: '#2E1A2E' }, // dusky mauve, like the moon painting's lower sky
  dusk: { bg: '#5E4560', ink: '#FCF1DC' }, // deep dusk mauve
  cream: { bg: '#FCF1DC', ink: '#1F1D4A' }, // the stickers' and title's cream, deep indigo text (Amanda asked, Dec 9)
  slate: { bg: '#3F4550', ink: '#FCF1DC' }, // dark slate grey, cream text (Amanda asked, Dec 9, with the gold title)
  darkslate: { bg: '#262A31', ink: '#FCF1DC' }, // darker slate (Dec 9, with the orange title)
  indigo: { bg: '#1F1D4A', ink: '#FCF1DC' }, // the deep indigo of the outline and sign-off
  black: { bg: '#000000', ink: '#FCF1DC' }, // Amanda's pick (Dec 9): "like a black frame round a photo"; index.html matches
};
export const FRAME = FRAMES[params?.get('frame')] ?? FRAMES.black;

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

// Tag / button / text colours (Dec 9): Amanda felt the green and gold don't suit the moon start
// screen. Picked: rose, with a peach "+ Your pet" tag (now the default in src/palette.js).
// ?palette=<name> swaps PALETTE keys to compare; meadow = the old green and gold.
const INDIGO = '#1F1D4A';
export const PALETTES = {
  indigo: { text: INDIGO, bgDeep: '#CDB8E0' }, // keep the gold and wheat, indigo text, lavender for "muted"
  orange: { text: INDIGO, button: '#FF9A45', buttonDeep: '#E0701F', accent: '#F2621C', accentSoft: '#FFE0C4', bgDeep: '#CDB8E0' }, // matches title orange-2
  meadow: { text: '#1E3D17', bgDeep: '#A2E063', button: '#F5C443', buttonDeep: '#D99E22', accentSoft: '#F9E4AE', addTag: '#F5C443' }, // Meadow Zing, Dec 4-9
};
// "+ Your pet" tag: ?addtag=orange|peach (orange-2 title's middle / lightest colour) to compare.
export const ADD_TAGS = { orange: '#FF9A45', peach: '#FFC98A' };
const addTag = ADD_TAGS[params?.get('addtag')];
const basePalette = PALETTES[params?.get('palette')] ?? null;
export const DEV_PALETTE = addTag ? { ...basePalette, addTag } : basePalette;
