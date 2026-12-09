// Colour try-outs from Amanda's Dec 9 review, now the moon is the start screen's painting.
// Work in progress: the defaults stay as they were until she picks.
//
// Dev switches:
//   ?signoff=plum|indigo|deep   the "Chalantify!" sign-off colour (plum = current)
//   ?frame=green|plum|lavender|indigo
//                               the page colour round the game on a laptop, and the
//                               Loading / "turn your phone upright" screens (green = current;
//                               Amanda: the green clashes)
const params = import.meta.env?.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;

export const SIGNOFF_COLOURS = {
  plum: '#5E2741', // the title's outline plum (current)
  indigo: '#2B2A5C', // dark indigo
  deep: '#1F1D4A', // deeper indigo
};
export const SIGNOFF_COLOUR = SIGNOFF_COLOURS[params?.get('signoff')] ?? SIGNOFF_COLOURS.plum;

// bg = the page colour; ink = the Loading text and phone outline on it.
export const FRAMES = {
  green: { bg: '#1E3D17', ink: '#DBF7BE' }, // current
  plum: { bg: '#5E2741', ink: '#FCF1DC' },
  lavender: { bg: '#CDBFEA', ink: '#3A2E5C' },
  indigo: { bg: '#2B2A5C', ink: '#FCF1DC' },
};
export const FRAME = FRAMES[params?.get('frame')] ?? FRAMES.green;

/** Paint the page round the game (index.html reads --frame and --frame-ink). */
export function applyFrame(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc) return;
  doc.documentElement.style.setProperty('--frame', FRAME.bg);
  doc.documentElement.style.setProperty('--frame-ink', FRAME.ink);
}
