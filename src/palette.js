// Lavender / gold / pink. Text colours are checked for WCAG AA in tests/palette.test.js.
// PALETTE is what the game uses today. It is palette option 1 below and stays as-is
// until Amanda (design lead) picks from design/options.html.
export const PALETTE = {
  lavender: '#E9E0FB',
  lavenderDeep: '#CDBDF2',
  plum: '#3A2266', // main text
  gold: '#F4C542',
  goldDeep: '#D9A21B',
  pink: '#FF7BB0',
  pinkSoft: '#FFC4DC',
  white: '#FFFFFF',
};

export const hex = (c) => parseInt(c.slice(1), 16);

/** The UI's text / background pairs for any palette with the PALETTE keys. */
export const textPairsFor = (p) => [
  { name: 'HUD and body text on lavender', fg: p.plum, bg: p.lavender },
  { name: 'Button label on gold', fg: p.plum, bg: p.gold },
  { name: 'Chip label on white', fg: p.plum, bg: p.white },
  { name: 'Selected chip label on pink-soft', fg: p.plum, bg: p.pinkSoft },
  { name: 'Speech bubble text on white', fg: p.plum, bg: p.white },
];

// Text / background pairs used in the UI.
export const TEXT_PAIRS = textPairsFor(PALETTE);

// CANDIDATES for Amanda to choose from (previewed in design/options.html).
// Same keys as PALETTE. Not used by the game until one is chosen.
export const PALETTE_OPTIONS = {
  1: { label: 'Lilac Classic (current)', ...PALETTE },
  2: {
    label: 'Sorbet (lighter, airier)',
    lavender: '#F1EAFF',
    lavenderDeep: '#D9C8FA',
    plum: '#40205E',
    gold: '#FFD25C',
    goldDeep: '#E8AE1E',
    pink: '#FF8FBE',
    pinkSoft: '#FFD3E5',
    white: '#FFFFFF',
  },
  3: {
    label: 'Twilight Candy (deeper, punchier)',
    lavender: '#DCCFF7',
    lavenderDeep: '#B8A1EC',
    plum: '#2A1250',
    gold: '#FFBF2E',
    goldDeep: '#E39A00',
    pink: '#FF5C9D',
    pinkSoft: '#FFB3D1',
    white: '#FFFFFF',
  },
};

export const FONT = '"Trebuchet MS", "Arial Rounded MT Bold", system-ui, sans-serif';
