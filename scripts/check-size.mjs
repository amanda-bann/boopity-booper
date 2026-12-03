#!/usr/bin/env node
// First-load size budget for the built game (spec: web-deployment, "Loads quickly on a phone").
// Run after `npm run build`:  npm run size
//
// What counts as the FIRST LOAD (what a playtester downloads before they can play):
//   1. dist/index.html
//   2. The entry chunk(s) from dist/.vite/manifest.json plus everything they reach through
//      static `imports`, with their `css` and `assets`. `dynamicImports` are NOT followed:
//      those chunks load only when import() runs (e.g. the lazy MediaPipe loader).
//   3. Files Phaser loads at startup, which the bundler cannot see:
//      - every photo `src` in src/data/dogs.json (Preload loads them all)
//      - every 'assets/...' string literal in src/scenes/Boot.js and src/scenes/Preload.js
//        (today: assets/ui/logo.png, assets/audio/boop.wav, assets/audio/sneeze.wav)
//      - MUSIC_SRC from src/config.js when it is set
//      If Preload starts building paths at runtime, add them to EXTRA_STARTUP_ASSETS below.
//
// Sizing: JS, CSS, HTML, JSON, SVG and WASM are measured gzipped (GitHub Pages serves gzip);
// images and audio are measured raw (already compressed, Pages sends them as-is).
//
// Not counted, listed separately: lazy chunks, everything under dist/vendor/ (on-demand
// MediaPipe model and WebAssembly), and any other dist file nothing above references.
//
// Exit 1 if the first load is >= BUDGET_BYTES, or if a startup asset is missing from dist/.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
// "3 MB" read as 3,000,000 bytes (the stricter reading of the spec).
const BUDGET_BYTES = 3_000_000;
const EXTRA_STARTUP_ASSETS = [];
const GZIP_EXT = new Set(['.js', '.mjs', '.css', '.html', '.json', '.svg', '.wasm', '.txt', '.xml']);
const STARTUP_SOURCES = ['src/scenes/Boot.js', 'src/scenes/Preload.js'];

function fail(msg) {
  console.error(`\ncheck-size: ${msg}`);
  process.exit(1);
}

if (!existsSync(DIST)) fail('dist/ not found. Run `npm run build` first.');
const manifestPath = join(DIST, '.vite', 'manifest.json');
if (!existsSync(manifestPath)) fail('dist/.vite/manifest.json not found. Is build.manifest enabled in vite.config.js?');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

const toPosix = (p) => p.split(sep).join('/');
const stripLead = (p) => p.replace(/^\.?\//, '');

function sizeOf(rel) {
  const buf = readFileSync(join(DIST, rel));
  const gz = GZIP_EXT.has(extname(rel).toLowerCase());
  return { raw: buf.length, transfer: gz ? gzipSync(buf).length : buf.length, gz };
}

// --- 1 + 2: index.html and the static import graph from the manifest ---------------------
const firstLoad = new Map(); // rel path -> kind
firstLoad.set('index.html', 'html');

const seen = new Set();
function walk(key) {
  if (seen.has(key)) return;
  seen.add(key);
  const chunk = manifest[key];
  if (!chunk) return;
  firstLoad.set(chunk.file, chunk.isEntry ? 'entry js' : 'static import');
  for (const css of chunk.css ?? []) firstLoad.set(css, 'css');
  for (const a of chunk.assets ?? []) firstLoad.set(a, 'bundled asset');
  for (const imp of chunk.imports ?? []) walk(imp);
}
const entries = Object.keys(manifest).filter((k) => manifest[k].isEntry);
if (!entries.length) fail('no entry chunk in the manifest.');
entries.forEach(walk);

// --- 3: assets Phaser loads at runtime ---------------------------------------------------
const startup = new Set(EXTRA_STARTUP_ASSETS);
const dogs = JSON.parse(readFileSync(join(ROOT, 'src/data/dogs.json'), 'utf8')).dogs ?? [];
for (const d of dogs) for (const p of d.photos ?? []) if (p.src) startup.add(stripLead(p.src));
for (const src of STARTUP_SOURCES) {
  const text = readFileSync(join(ROOT, src), 'utf8');
  for (const m of text.matchAll(/['"`](assets\/[^'"`$]+)['"`]/g)) startup.add(m[1]);
}
const { MUSIC_SRC } = await import(pathToFileURL(join(ROOT, 'src/config.js')).href);
if (MUSIC_SRC) startup.add(stripLead(MUSIC_SRC));

const missing = [...startup].filter((p) => !existsSync(join(DIST, p)));
for (const p of startup) if (!missing.includes(p)) firstLoad.set(p, 'startup asset');

// --- Everything else in dist/ -----------------------------------------------------------
function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [toPosix(relative(DIST, full))];
  });
}
const lazyFiles = new Set();
for (const chunk of Object.values(manifest)) {
  if (firstLoad.has(chunk.file)) continue;
  lazyFiles.add(chunk.file);
  for (const css of chunk.css ?? []) if (!firstLoad.has(css)) lazyFiles.add(css);
  for (const a of chunk.assets ?? []) if (!firstLoad.has(a)) lazyFiles.add(a);
}
const notCounted = [];
for (const rel of listFiles(DIST)) {
  if (firstLoad.has(rel) || rel.startsWith('.vite/')) continue;
  const kind = rel.startsWith('vendor/') ? 'vendor (on demand)' : lazyFiles.has(rel) ? 'lazy chunk' : 'unreferenced';
  notCounted.push([rel, kind]);
}

// --- Report ---------------------------------------------------------------------------
const kb = (n) => `${(n / 1024).toFixed(1)} kB`;
function table(rows) {
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  return rows
    .map((r, ri) => {
      const line = r.map((c, i) => (i >= 2 ? String(c).padStart(w[i]) : String(c).padEnd(w[i]))).join('  ');
      return ri === 0 ? `${line}\n${w.map((n) => '-'.repeat(n)).join('  ')}` : line;
    })
    .join('\n');
}

let total = 0;
const rows = [['File', 'Kind', 'Raw', 'Transfer']];
const sorted = [...firstLoad].sort((a, b) => a[0].localeCompare(b[0]));
for (const [rel, kind] of sorted) {
  const s = sizeOf(rel);
  total += s.transfer;
  rows.push([rel, kind, kb(s.raw), `${kb(s.transfer)}${s.gz ? ' gz' : ''}`]);
}
rows.push(['TOTAL first load', '', '', kb(total)]);
console.log('\nFirst load (what a player downloads before they can play)\n');
console.log(table(rows));

if (notCounted.length) {
  let other = 0;
  const lrows = [['File', 'Kind', 'Raw', 'Transfer']];
  for (const [rel, kind] of notCounted.sort((a, b) => a[0].localeCompare(b[0]))) {
    const s = sizeOf(rel);
    other += s.transfer;
    lrows.push([rel, kind, kb(s.raw), `${kb(s.transfer)}${s.gz ? ' gz' : ''}`]);
  }
  lrows.push(['TOTAL not counted', '', '', kb(other)]);
  console.log('\nNot counted (downloaded only on demand, or not referenced at startup)\n');
  console.log(table(lrows));
}

const pct = ((total / BUDGET_BYTES) * 100).toFixed(1);
console.log(`\nBudget: ${kb(total)} of ${kb(BUDGET_BYTES)} (${pct}%, budget = ${BUDGET_BYTES.toLocaleString('en-US')} bytes)`);
if (missing.length) fail(`startup assets missing from dist/ (Preload would 404):\n  ${missing.join('\n  ')}`);
if (total >= BUDGET_BYTES) fail(`first load is ${kb(total)}, at or over the ${kb(BUDGET_BYTES)} budget.`);
console.log('check-size: OK');
