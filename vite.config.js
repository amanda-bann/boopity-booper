import { defineConfig } from 'vite';

// GitHub Pages serves the site at https://<user>.github.io/boopity-booper/.
// Dev (`vite`) serves at '/'. `vite preview` serves the built dist/, so it needs the
// build base too, or every asset 404s. Everything that builds a URL must go through
// import.meta.env.BASE_URL (Preload does: this.load.setPath(BASE_URL)) so that
// files copied from public/ resolve under the base in both modes.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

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
  },
}));
