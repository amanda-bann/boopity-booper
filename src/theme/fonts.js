// The UI font: Nunito (Amanda's pick, Dec 4, 2026), SIL OFL 1.1, self-hosted from
// public/assets/fonts/ (latin subset only; the CSP allows font-src 'self'). Licence text:
// public/assets/fonts/licenses/nunito-OFL.txt. Files come from @fontsource/nunito v5.3.0,
// copied by hand: no npm dependency was added.
//
// The 12 other fonts tried on the way live at the local git tag ui-exploration-dec4.
export const NUNITO = {
  name: 'Nunito',
  family: 'Nunito',
  files: [
    { weight: '400', file: 'nunito-latin-400-normal.woff2' },
    { weight: '700', file: 'nunito-latin-700-normal.woff2' },
  ],
  bold: 'bold',
};

/**
 * Load a font's files with the FontFace API so Phaser Text can use them.
 * Resolves (never rejects) within timeoutMs, so a missing file can't stall the boot:
 * the text then falls back to the system font stack.
 */
export async function loadFont(font, baseUrl = '/', timeoutMs = 3000) {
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
  let timer;
  const timeout = new Promise((res) => (timer = setTimeout(() => res(false), timeoutMs)));
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}
