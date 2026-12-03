# Boopity Booper: security and privacy

Owner: cybersecurity engineer. Last reviewed: 2026-12-02 (sprint-mode-beta).
Automated checks: `tests/security.test.js` (runs in `npm test`, so in CI before every deploy).

## What we protect

| Asset | Where it lives | Why it matters |
|---|---|---|
| Player dog photos | IndexedDB `boopity/dogs`, as re-encoded WebP/JPEG/PNG blobs | Photos taken in homes; the original may carry GPS |
| Dog names and nose marks | Same IndexedDB record | Player-typed text; a name may be a real pet's or person's name |
| Selection and mute flags | localStorage `boopity.dog`, `boopity.muted` | Not sensitive (an id like `user:abc123`) |
| Built-in dog photos | `public/assets/dogs/` (committed, public) | Amanda's own photos: must carry no EXIF/GPS |
| Raw photos | `raw-photos/` (gitignored, local only) | Originals with full EXIF/GPS |
| Repo and deploy pipeline | GitHub, GitHub Actions, Pages | Whoever can change these can change what players run |

There is no backend, no account, no cookie and no server-side data. The whole security model is: **the page only runs our own code, and our code never sends anything anywhere.**

## Threats, mitigations and tests

| # | Threat | Mitigation | Tested by |
|---|---|---|---|
| T1 | **Network exfiltration** of photos, names or noses (our code, a dependency, or injected code) | No game code calls a network API (empty `NETWORK_ALLOWLIST`). CSP `connect-src` and `img-src` fall back to `'self'`, so even a beacon via `new Image().src` to another site is blocked. MediaPipe is self-hosted. | `security.test.js` §2 (network APIs), §3 (no absolute URLs), §4 (CSP: no hosts, `connect-src` same-origin). Manual: the spec's "network check while adding a dog" scenario in device testing. |
| T2 | **Third-party telemetry inside MediaPipe.** `@mediapipe/tasks-vision` 1.2.3 has a built-in usage logger: it POSTs task stats (task name, CPU/GPU, latency counts; no image data) to `https://odml.pa.googleapis.com/v1/log` every 60 s and on `close()`. | Blocked twice: the CSP (`connect-src` is `'self'`) and `src/byod/netguard.js`, which refuses every cross-origin `fetch` while background removal runs. **Never add a Google host to the CSP.** | §4 (`connect-src` stays same-origin; no host anywhere), §3 (tracker list includes `odml.pa.googleapis`). |
| T3 | **XSS through the dog name** (e.g. `<img src=x onerror=…>`) | Names are cleaned (`src/byod/names.js`), limited to 20 characters, and drawn only with Phaser `Text` (canvas `fillText`, never parsed as HTML). The name `<input>` is read and written through `.value` only. `script-src 'self'` with no `'unsafe-inline'` means injected markup could not run script anyway. | §1 bans `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `createContextualFragment`, `srcdoc`, `javascript:` URLs, `setAttribute('on…')` and Phaser's `createFromHTML`/`createFromCache`/`setHTML` (they set `innerHTML`). §4 checks `script-src`. Spec scenario "Name with markup characters". |
| T4 | **String-to-code** (`eval`, `new Function`, string timers, computed `import()`) | Banned in our code; CSP has no `'unsafe-eval'`. | §1, §4. |
| T5 | **Malicious or huge image files** from the picker | The browser decodes the file (`createImageBitmap`) in its sandboxed image decoders; we never parse image bytes in JS. Only the re-encoded pixels are kept (≤ 720 px), so a crafted file cannot survive into storage. SVGs are rasterised too and images cannot run script. Remaining risk: a very large image can run a phone out of memory (only the player's own tab; see finding L4). | `tests/photo.test.js` (BYOD engineer). Manual: try a 50 MP panorama and a renamed `.txt`. |
| T6 | **EXIF/GPS leaks** in committed photos or stored player photos | `scripts/photos.mjs` strips all metadata; `raw-photos/` and `*.heic`/`*.HEIC` are gitignored. Player photos are re-encoded from canvas pixels, which carries no EXIF. | §5: `.gitignore` rules checked with `git check-ignore` (Linux case rules); no raw photo, HEIC or `.env` would be committed; **every** committable image (whole repo, not only `public/`) has no EXIF, XMP or IPTC. Also `tests/no-exif.test.js`. |
| T7 | **Supply chain: npm packages** | Two runtime dependencies (Phaser, MediaPipe Tasks); dev tools only run locally/CI. `npm ci` from the lockfile. Release gate: `npm audit` with no high or critical issues. | §7: every lockfile entry comes from `registry.npmjs.org` with an integrity hash. Release checklist below. |
| T8 | **Supply chain: vendored files** (`public/vendor/mediapipe/`) swapped for something else | WASM files must be byte-identical to the locked npm package; the model is pinned by SHA-256 (verified against Google's published file on 2026-12-02). | §7: vendor files match `node_modules/@mediapipe/tasks-vision/wasm/` or a pinned hash. |
| T9 | **Compromised CDN** | We use none. Every script, font, model and WASM file is served from our own origin. | §3 (no absolute URLs), §4 (no hosts in the CSP). |
| T10 | **Secrets in the repo** | There are none to leak (no backend, no API keys). `.env*` is gitignored. | §6: regex scan for private keys, AWS/Google/GitHub/Slack/Stripe/npm tokens, JWTs and `password = "…"`-style assignments in every committable text file. |
| T11 | **Clickjacking / framing.** Pages cannot send headers, and `frame-ancestors` is ignored in a `<meta>` CSP. | Accepted for the beta. There is nothing to steal by framing: no account, no purchase. Browsers partition storage in third-party iframes, so a framing site cannot see saved dogs, and anything "added" in a frame stays on the device. Revisit if the game ever moves to a host that can send headers (`frame-ancestors 'none'`). | §4 makes sure `frame-ancestors` is not put in the meta tag, where it would give false comfort. |
| T12 | **Shared devices and storage eviction** | Dogs are saved only on this browser, unencrypted, like any site data. Anyone using the same browser profile can see and play them; the player can delete them. Private browsing loses them on close, and Safari can evict script-written storage after 7 days without a visit (not for Home Screen web apps). The game says "saved on this device" (spec). | Manual (device checklists). Optional: call `navigator.storage.persist()` after the first save. |
| T13 | **Dev server exposure.** `npm run dev` uses `--host`, so anyone on the same Wi-Fi can request any file under the project root, **including `raw-photos/` originals with GPS** (verified: `GET /raw-photos/<file>.JPG` returned the 3.3 MB original). | Add `raw-photos` to `server.fs.deny` in `vite.config.js` (request R2; verified to return 403, also for `/@fs/`, upper-case and %-encoded paths). Only use `--host` when testing on a phone, on a trusted network. | Not automated yet (needs R2 first). |

## Content Security Policy

GitHub Pages cannot set response headers, so the CSP is a `<meta http-equiv>` tag in `index.html`. It must come before any script (tested). A meta CSP ignores `frame-ancestors`, `report-uri`/`report-to` and `sandbox`, and has no report-only mode.

### Current policy

```
default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self'
```

This is good: scripts only from our origin, no `eval`, nothing from other hosts, and network calls (`connect-src`) fall back to `'self'`. Two gaps: `base-uri` and `form-action` do **not** fall back to `default-src`, so they are unrestricted; and as it stands, **background removal will fail** because WebAssembly is not allowed (finding M2).

### What each source is for (checked against the code)

- **`img-src data:`**: needed. Phaser 3.90 loads its built-in `__DEFAULT`, `__MISSING` and `__WHITE` textures and its blend-mode feature test from `data:image/png` URLs (`phaser.esm.js` lines ~16412, ~23957). The `<link rel="icon" href="data:,">` also uses it.
- **`img-src blob:`**: needed. Phaser's loader fetches images with XHR and shows them through `URL.createObjectURL` (default `loader.imageLoadType: 'XHR'`), and `src/byod/runtime.js` turns saved photos into `blob:` URLs.
- **`media-src blob:`**: not needed. Phaser plays sound through Web Audio, which loads files with XHR (`connect-src`) and `decodeAudioData`; no `blob:` media URLs are made. Drop it, then check sound on iOS and Android.
- **`style-src 'unsafe-inline'`**: needed for the inline `<style>` in `index.html` and the `<style>` tags Vite injects in dev. Low risk: without a markup-injection point (§1) there is nowhere to inject CSS. It could be replaced with a `'sha256-…'` hash later, but that breaks Vite dev CSS, so it is not worth it for the beta.
- **Fonts**: `font-src` falls back to `'self'`, which fits self-hosted `.woff2` files. Do not load fonts from Google Fonts or as `data:` URLs.

**Phaser 3.90 needs** (searched `node_modules/phaser/dist/phaser.esm.js`, the file Vite bundles): no `eval`; one `new Function('return this')` in webpack's global shim, but it runs only when `globalThis` is missing, so never in a supported browser; no `Worker`, `fetch`, `sendBeacon` or `WebSocket` (`importScripts` appears only in `typeof` checks); `XMLHttpRequest` for the loader (same origin); `innerHTML` only in `DOMElement.createFromHTML`/`setHTML` and `HTMLTextureFile`, which we ban/do not use. The `https://phaser.io` URL appears only in the console banner, which is off (`banner: false`).

### Background removal: `'wasm-unsafe-eval'` and workers

**What `'wasm-unsafe-eval'` allows:** `WebAssembly.compile`, `instantiate`, `instantiateStreaming` and `new WebAssembly.Module`, for any bytes our JavaScript passes to them. **What it does not allow:** `eval`, `new Function`, string timers, inline scripts or scripts from other hosts. WebAssembly runs in the same sandbox as our JS, with no extra powers: it can only call the JS functions we give it, so it cannot touch the DOM or the network by itself.

**Is it acceptable? Yes.** To abuse it, an attacker must already run JavaScript in our page (then they need no WASM) or serve a WASM file from our origin (only the pinned files in `public/vendor/mediapipe/wasm/` exist, and §7 checks them). With `connect-src 'self'` the bytes cannot come from another site. The cost: a meta CSP covers the whole page, so the allowance exists from first load, not only after the tap. It is still far narrower than `'unsafe-eval'`, which must **never** be added, not even as a fallback for old browsers.

Browser support: Chrome/Edge 97+, Firefox 102+, Safari 16+. On older Safari the keyword is unknown, WebAssembly is blocked, and the feature fails into its "keep the cropped photo" fallback, as the spec requires.

**Workers: not needed.** MediaPipe Tasks Vision 1.2.3 (checked in `vision_bundle.mjs` and `wasm/vision_wasm_internal.js`) creates no workers, uses no `eval` or `new Function` (Emscripten's `createNamedFunction` uses `Object.defineProperty`), loads its loader with a same-origin `<script>` element (`script-src 'self'`), and fetches the `.wasm` and the model with `fetch` (`connect-src 'self'`). Phaser makes no workers either. So **do not add `worker-src`**. If a later version needs one, use `worker-src 'self'`; `blob:` workers would be allowed by the test, but they make code review harder.

### Recommended final policy (request R1)

```
default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'
```

`connect-src`, `font-src` and `media-src` are listed explicitly so nobody loosens `default-src` by accident. `object-src 'none'`, `base-uri 'none'` and `form-action 'none'` close the gaps that `default-src` does not cover. After changing it, do task 10.1 again: load the game, add a dog, remove a background, play a round, and check that the console shows no CSP errors. The one expected exception is a message from `netguard.js` ("Blocked a request to https://odml.pa.googleapis.com…"); that is the telemetry being refused.

### Vite dev server

- The dev server adds `<script type="module" src="/@vite/client">` (an external, same-origin script) and injects CSS as `<style>` tags; both work with the policy above.
- Hot reload uses a WebSocket to the same host and port. Current browsers count that as `'self'` under `connect-src`. If an old browser blocks it, reload by hand; do not add `ws:` to the production policy.
- The dev server serves the whole project folder (T13). Use `vite preview` (the built `dist/` only) when showing the game to others on a network.

## Release checklist (task 10.2)

Run these on the commit you are about to tag as beta, after `npm ci`:

1. `npm audit --omit=dev`: no high or critical issues in what players download (Phaser, MediaPipe). Required.
2. `npm audit`: no high or critical issues in the dev tools (Vite, Vitest, sharp). Fix or write down why it does not apply.
3. `npm test`: green, including `tests/security.test.js` (secret scan, no network APIs, no outside URLs, CSP rules, vendor hashes, no EXIF in any committable image).
4. `git status` and `git ls-files`: no `raw-photos/`, `.env`, `.heic`/`.heif`, `dist/` or design scratch files with photos.
5. Secret scan of the **history**, not only the working tree: `git log -p | grep -E 'BEGIN .*PRIVATE KEY|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|gh[pousr]_[A-Za-z0-9]{36}'` returns nothing. In the GitHub repo, turn on **Settings → Code security → Secret scanning and Push protection** (free for public repos).
6. No trackers: open the deployed link in a private window with dev tools on **Network**. Play a round, add a dog, remove its background, delete it. Every request must go to `<user>.github.io`. The console shows no CSP errors (apart from the expected `netguard` line).
7. View source on the deployed page: the CSP meta tag is the recommended one, it comes before the first `<script>`, and there are no inline scripts.
8. `dist/` has no source maps (`find dist -name '*.map'` returns nothing) and no `.vite/` folder.
9. `public/vendor/` changed? Then the pinned hashes in `tests/security.test.js` were updated in a reviewed change.

## Results on 2026-12-02

- `npm audit --omit=dev`: **0 vulnerabilities**. `npm audit` (all 97 packages): **0 vulnerabilities**.
- Lockfile: every package comes from `registry.npmjs.org` with an integrity hash. The only package with an install script is `fsevents` (an optional macOS file watcher, used by the dev tools).
- `public/vendor/mediapipe/wasm/*` is byte-identical to `@mediapipe/tasks-vision@1.2.3`. `deeplab_v3.tflite` matches Google's published model (SHA-256 `ff36e24d…d561b3`).
- The deploy workflow has least-privilege `permissions` (contents read, pages write, id-token write). Its actions are pinned to major tags (`@v5`, `@v4`). That is acceptable for GitHub's own actions; pinning to commit SHAs would be stricter.
