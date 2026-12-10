// "Rose" (Dec 9, 2026, Amanda's pick, work in progress): deep indigo text and outlines (the title's
// outline and the sign-off), peach buttons and "+ Your pet" tag (the lightest
// colour of the orange title). Replaced "Meadow Zing" (green / gold, Dec 4), which didn't suit the
// moon start screen; dev ?palette=meadow shows it again.
import { DEV_CREAM } from './dev/warmLook.js';
import { DEV_PALETTE } from './dev/colourLook.js';

// Text colours are checked for WCAG AA in tests/palette.test.js.
export const PALETTE = {
  bg: '#DBF7BE', // soft spring green: the fallback wash (only if a painting fails to load)
  bgDeep: '#C9B0D6', // soft lavender: the muted sound sticker, soft fills
  text: '#1F1D4A', // deep indigo: all text and outlines
  button: '#FFC98A', // peach, like the "+ Your pet" tag: buttons on Sprint, Chill, pet and score screens (Amanda, Dec 9; was rose)
  buttonDeep: '#F2A65E',
  accent: '#EF7340', // warm orange: "achoo!", highlights
  accentSoft: '#FBE1E8', // pale blush: selected chip
  addTag: '#FFC98A', // peach: the "+ Your pet" tag
  white: DEV_CREAM ?? '#FCF1DC', // warm cream, not pure white (Amanda, Dec 6: cream 2). Dev ?cream=0..3 compares.
  ...DEV_PALETTE, // dev ?palette=meadow|indigo|orange, ?addtag=orange|peach (src/dev/colourLook.js), Dec 9
};

export const hex = (c) => parseInt(c.slice(1), 16);

/** The UI's text / background pairs for any palette with the PALETTE keys. */
export const textPairsFor = (p) => [
  { name: 'HUD and body text on the fallback wash', fg: p.text, bg: p.bg },
  { name: 'Button label on the button colour', fg: p.text, bg: p.button },
  { name: '"+ Your pet" label on its tag', fg: p.text, bg: p.addTag },
  { name: 'Chip label on white', fg: p.text, bg: p.white },
  { name: 'Selected chip label on the selected colour', fg: p.text, bg: p.accentSoft },
  { name: 'Speech bubble text on white', fg: p.text, bg: p.white },
  { name: 'Icon ink on the muted sticker', fg: p.text, bg: p.bgDeep },
  { name: 'Speech bubble and toast', fg: p.text, bg: p.accentSoft },
];

// Text / background pairs used in the UI.
export const TEXT_PAIRS = textPairsFor(PALETTE);

export const FONT = '"Trebuchet MS", "Arial Rounded MT Bold", system-ui, sans-serif';
