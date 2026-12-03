// Copies the pure palette and background-pattern code into design/options.html, so the
// page stays one self-contained file (it opens from file://, where module imports are
// blocked) and its previews draw exactly what the game would draw.
// Run after changing src/palette.js or src/art/background.js:  node design/build-options.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const strip = (s) => s.replace(/^import .*$/gm, '').replace(/^export /gm, '');

const palette = strip(read('src/palette.js'));
const bgSrc = read('src/art/background.js');
const from = bgSrc.indexOf('// ---- Helpers');
const to = bgSrc.indexOf('function generate(');
if (from < 0 || to < 0) throw new Error('background.js markers not found');
const patterns = strip(bgSrc.slice(from, to));

const BEGIN = '// BEGIN GENERATED';
const END = '// END GENERATED';
const page = read('design/options.html');
const a = page.indexOf(BEGIN);
const b = page.indexOf(END);
if (a < 0 || b < 0) throw new Error('options.html markers not found');
const body = `${BEGIN} from src/palette.js and src/art/background.js by design/build-options.mjs. Do not edit by hand.\n${palette}\n${patterns}\n`;
writeFileSync(new URL('design/options.html', root), page.slice(0, a) + body + page.slice(b));
console.log('design/options.html updated');
