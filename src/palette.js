// "Meadow Zing": spring green, honey gold, warm orange. Soft but happy.
// Amanda (design lead) picked it on Dec 4, 2026, replacing lavender / gold / pink.
import { DEV_CREAM } from './dev/warmLook.js';

// Text colours are checked for WCAG AA in tests/palette.test.js.
export const PALETTE = {
  bg: '#DBF7BE', // soft spring green: the background wash
  bgDeep: '#A2E063', // brighter green: wash edges, soft fills
  text: '#1E3D17', // deep forest: all text, outlines, the laptop letterbox
  button: '#F5C443', // honey gold
  buttonDeep: '#D99E22',
  accent: '#EF7340', // warm orange: "achoo!", highlights
  accentSoft: '#F9E4AE', // pale wheat: selected chip
  white: DEV_CREAM ?? '#FCF1DC', // warm cream, not pure white (Amanda, Dec 6: cream 2). Dev ?cream=0..3 compares.
};

export const hex = (c) => parseInt(c.slice(1), 16);

/** The UI's text / background pairs for any palette with the PALETTE keys. */
export const textPairsFor = (p) => [
  { name: 'HUD and body text on the green background', fg: p.text, bg: p.bg },
  { name: 'Button label on gold', fg: p.text, bg: p.button },
  { name: 'Chip label on white', fg: p.text, bg: p.white },
  { name: 'Selected chip label on pale wheat', fg: p.text, bg: p.accentSoft },
  { name: 'Speech bubble text on white', fg: p.text, bg: p.white },
  { name: 'Icon ink on the bright green (muted) sticker', fg: p.text, bg: p.bgDeep },
  { name: 'Speech bubble and toast on pale wheat', fg: p.text, bg: p.accentSoft },
];

// Text / background pairs used in the UI.
export const TEXT_PAIRS = textPairsFor(PALETTE);

export const FONT = '"Trebuchet MS", "Arial Rounded MT Bold", system-ui, sans-serif';
