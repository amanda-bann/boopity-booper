// Font shortlist for Amanda (dev only: ?font=a..m, or ?font=system for the current font).
// All SIL OFL 1.1 except Chewy (Apache 2.0), self-hosted from public/assets/fonts/ (latin subset only; the CSP allows
// font-src 'self'). Licence texts: public/assets/fonts/licenses/. Files come from the
// @fontsource packages (v5.3.0), copied by hand: no npm dependency was added.
//
// These load ONLY when a dev flag asks for them, so the normal first load is unchanged.
export const FONTS = {
  a: {
    key: 'a',
    name: 'Shantell Sans',
    family: 'Shantell Sans',
    files: [
      { weight: '400', file: 'shantell-sans-latin-400-normal.woff2' },
      { weight: '700', file: 'shantell-sans-latin-700-normal.woff2' },
    ],
    bold: 'bold',
  },
  b: {
    key: 'b',
    name: 'Bricolage Grotesque',
    family: 'Bricolage Grotesque',
    files: [
      { weight: '400', file: 'bricolage-grotesque-latin-400-normal.woff2' },
      { weight: '700', file: 'bricolage-grotesque-latin-700-normal.woff2' },
    ],
    bold: 'bold',
  },
  c: {
    key: 'c',
    name: 'Young Serif',
    family: 'Young Serif',
    // One weight only, and it is already sturdy: never ask the browser to fake a bold.
    files: [{ weight: '400', file: 'young-serif-latin-400-normal.woff2' }],
    bold: 'normal',
  },
  d: {
    key: 'd',
    name: 'Mali',
    family: 'Mali',
    files: [
      { weight: '400', file: 'mali-latin-400-normal.woff2' },
      { weight: '700', file: 'mali-latin-700-normal.woff2' },
    ],
    bold: 'bold',
  },
  // Second round (Dec 4), for the die-cut sticker look: rounder, bubblier, softer.
  e: {
    key: 'e',
    name: 'Fredoka',
    family: 'Fredoka',
    files: [
      { weight: '400', file: 'fredoka-latin-400-normal.woff2' },
      { weight: '700', file: 'fredoka-latin-700-normal.woff2' },
    ],
    bold: 'bold',
  },
  f: {
    key: 'f',
    name: 'Baloo 2',
    family: 'Baloo 2',
    files: [
      { weight: '400', file: 'baloo-2-latin-400-normal.woff2' },
      { weight: '700', file: 'baloo-2-latin-700-normal.woff2' },
    ],
    bold: 'bold',
  },
  g: {
    key: 'g',
    name: 'Nunito',
    family: 'Nunito',
    files: [
      { weight: '400', file: 'nunito-latin-400-normal.woff2' },
      { weight: '700', file: 'nunito-latin-700-normal.woff2' },
    ],
    bold: 'bold',
  },
  h: {
    key: 'h',
    name: 'Sniglet',
    family: 'Sniglet',
    // Sniglet's heavy cut is 800; it is registered as the bold (700) face.
    files: [
      { weight: '400', file: 'sniglet-latin-400-normal.woff2' },
      { weight: '700', file: 'sniglet-latin-800-normal.woff2' },
    ],
    bold: 'bold',
  },
  i: {
    key: 'i',
    name: 'Grandstander',
    family: 'Grandstander',
    files: [
      { weight: '400', file: 'grandstander-latin-400-normal.woff2' },
      { weight: '700', file: 'grandstander-latin-700-normal.woff2' },
    ],
    bold: 'bold',
  },
  j: {
    key: 'j',
    name: 'Chewy',
    family: 'Chewy',
    // One weight only: never ask the browser to fake a bold.
    files: [
      { weight: '400', file: 'chewy-latin-400-normal.woff2' },
    ],
    bold: 'normal',
  },
  k: {
    key: 'k',
    name: 'Lilita One',
    family: 'Lilita One',
    // One weight only: never ask the browser to fake a bold.
    files: [
      { weight: '400', file: 'lilita-one-latin-400-normal.woff2' },
    ],
    bold: 'normal',
  },
  l: {
    key: 'l',
    name: 'Gluten',
    family: 'Gluten',
    files: [
      { weight: '400', file: 'gluten-latin-400-normal.woff2' },
      { weight: '700', file: 'gluten-latin-700-normal.woff2' },
    ],
    bold: 'bold',
  },
  // Third round (Dec 4): side-by-side with Nunito. Modern, soft, clean; slightly squarer.
  m: {
    key: 'm',
    name: 'Rubik',
    family: 'Rubik',
    files: [
      { weight: '400', file: 'rubik-latin-400-normal.woff2' },
      { weight: '700', file: 'rubik-latin-700-normal.woff2' },
    ],
    bold: 'bold',
  },
};

/**
 * Load a candidate's files with the FontFace API so Phaser Text can use them.
 * Resolves (never rejects) within timeoutMs, so a missing file can't stall the boot.
 */
export async function loadFont(font, baseUrl = '/', timeoutMs = 4000) {
  if (!font || typeof FontFace === 'undefined' || typeof document === 'undefined') return false;
  const work = Promise.all(
    font.files.map(async ({ weight, file }) => {
      const face = new FontFace(font.family, `url(${baseUrl}assets/fonts/${file}) format("woff2")`, { weight, style: 'normal' });
      await face.load();
      document.fonts.add(face);
    }),
  ).then(
    () => true,
    (e) => (console.warn(`Font ${font.name} did not load`, e), false),
  );
  const timeout = new Promise((res) => setTimeout(() => res(false), timeoutMs));
  return Promise.race([work, timeout]);
}
