import { defineConfig } from 'vite';

// GitHub Pages serves the site at https://<user>.github.io/boopity-booper/.
// Dev (`vite`) serves at '/'. `vite preview` serves the built dist/, so it needs the
// build base too, or every asset 404s. Everything that builds a URL must go through
// import.meta.env.BASE_URL (Preload does: this.load.setPath(BASE_URL)) so that
// files copied from public/ resolve under the base in both modes.
import { execSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// The live build leaves out what players can't reach yet, so the public site carries only the
// game they play. Lamp is off for players (LAMP_ENABLED is dev-only), so its scene code and its
// files stay out; the dev server and the tests are unchanged. The Parting Glass is the old Chill
// track (dev: ?chillmusic=pg). Everything stays in the repo for later work.
const LEFT_OUT_OF_LIVE_BUILD = ['assets/lamp', 'assets/ui/bg-lamp-room.jpg', 'assets/audio/parting-glass.m4a'];
const LAMP_OFF = fileURLToPath(new URL('./src/scenes/LampOff.js', import.meta.url));

function leaveOutOfLiveBuild() {
  let outDir;
  return {
    name: 'leave-out-of-live-build',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    resolveId(source, importer) {
      if (source === './scenes/Lamp.js' && importer && importer.replace(/\\/g, '/').endsWith('/src/main.js')) return LAMP_OFF;
      return null;
    },
    closeBundle() {
      for (const rel of LEFT_OUT_OF_LIVE_BUILD) rmSync(path.join(outDir, rel), { recursive: true, force: true });
    },
  };
}

// Shown on the start screen (bottom right) with UI_RELEASE_DATE: bump both together.
const appVersion = JSON.parse(readFileSync(new URL('./package.json', import.meta.url))).version;

const buildId = (() => {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return `local-${new Date().toISOString().slice(0, 16)}`;
  }
})();

export default defineConfig(({ command, isPreview }) => ({
  define: { __BUILD_ID__: JSON.stringify(buildId), __APP_VERSION__: JSON.stringify(appVersion) },
  plugins: [leaveOutOfLiveBuild()],
  base: command === 'build' || isPreview ? '/boopity-booper/' : '/',
  server: {
    // `npm run dev` uses --host so phones on the Wi-Fi can play. The dev server would
    // otherwise serve the whole project folder, including raw-photos/ (originals
    // with GPS). Setting deny replaces Vite's defaults, so those are repeated here.
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/raw-photos/**', '**/*.{heic,HEIC,heif,HEIF}'] },
  },
  build: {
    target: 'es2020',
    // dist/.vite/manifest.json: scripts/check-size.mjs reads it to find the
    // entry chunk and its static imports (the first load) versus lazy chunks.
    manifest: true,
    // No production source maps: they would publish the full source next to the
    // game for no player benefit. Use `npx vite build --sourcemap` locally to debug.
    sourcemap: false,
    // Phaser alone is ~1.2 MB minified, so Vite's 500 kB warning is just noise.
    chunkSizeWarningLimit: 1600,
    // Default Vite behaviour, kept explicit: only the entry's static imports get
    // <link rel="modulepreload"> in index.html. Chunks behind import() (e.g. the
    // lazy MediaPipe loader) are fetched only when import() actually runs.
    modulePreload: { polyfill: true },
    rolldownOptions: {
      output: {
        // Phaser gets its own chunk: it changes far less often than game code,
        // so returning players keep it cached across deploys (hashed filename).
        codeSplitting: {
          groups: [{ name: 'phaser', test: /[\\/]node_modules[\\/]phaser[\\/]/ }],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    // GitHub's runners are slower than a Mac: the Lamp wax simulations (10 minutes of steps,
    // 2.3 s locally) went past Vitest's 5 s default there and failed the first deploy (Dec 10).
    // The limit only exists to catch a test that hangs; 20 s still does that.
    testTimeout: 20000,
  },
}));
