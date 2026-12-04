## Context

The game's name is **Boopity Booper** (decided Dec 2, 2026), and it is used for the logo, the repo, the store listing, and Vite's `base` path.

Boopity Booper is a new project, so no code exists yet. It uses the same workflow as Sprout Nova: Phaser 3 in JavaScript, built with Claude Code, with OpenSpec holding the specs. The time budget is about 4 hours in the week of Dec 1, 2026 and 12–16 hours in build week. The deadlines are a prototype at a public link by Fri Dec 4 and beta-ready by Thu Dec 10. The game is static, has no backend, and must work well with a finger on a phone. It is being built as a product, and bring-your-own-dog is the main hook, so it ships in the beta.

## Goals / Non-Goals

**Goals:**
- A Sprint mode loop that is fun and reliable on a phone: start → 30-second round → results.
- A nose hitbox driven by data, so adding a photo means editing data, not code.
- Speed and timing values in one config file, so they can be tuned after playtesting.
- Bring your own dog that runs fully on the device: no upload, no server, and no moderation.
- A small, safe static deploy on GitHub Pages.

**Non-Goals:**
- Chill mode, unlockable packs, saved scores, accounts, and sending player photos to a server (sharing and challenge links come later).
- Native app or App Store builds.
- Pixel-perfect hit detection on the dog's outline.

## Decisions

### Scenes: Boot → Preload → Start → Sprint → Results
Each screen is its own Phaser scene. Boot sets the scale mode and loads the loading-bar assets. Preload loads `dogs.json` and every asset it lists, then validates the data. Sprint receives the chosen dog from Start, and Results receives `{ dogName, score }` from Sprint. The mute button is drawn by a small `HudScene` that runs above the other scenes, so it is on every screen.
- *Alternative:* one scene with states. This was rejected because separate scenes keep each spec in one file and match Sprout Nova.

### Nose data stored as normalised fractions in `src/data/dogs.json`
Each entry looks like `{ name, owner, consent: true, photos: [{ key, src, nose: { x, y, r } }] }`, where `x`, `y`, and `r` are 0–1 fractions of the image. At runtime the hitbox centre is `sprite.getTopLeft() + (x·displayWidth, y·displayHeight)`, and its radius is `max(r·displayWidth, 22 CSS px)`. This meets the 44 × 44 minimum. A tap counts as a boop when its distance from the centre is at most the radius, which is a circle test.
- *Alternative:* Phaser physics bodies or a custom hit area on the sprite. This was rejected because a pure function `isBoop(pointer, sprite, nose)` is simpler to unit test and easy to review in code review.
- Nose positions for Tek and Snorri are recorded with the same in-game nose marker that players use. In dev builds it has an "export JSON" button. This means one tool, and Amanda tests the BYOD flow every time she adds a photo.

### Input: one `pointerdown` listener on the scene
The scene listens for `pointerdown` once and classifies each tap as a boop or a miss with `isBoop`. Phaser's unified pointer already removes duplicate touch and mouse events. The CSS `touch-action: none` and `user-scalable=no` stop zoom and scrolling. The mute button calls `event.stopPropagation()` so it never counts as a miss.

### Boop juice: one `BoopFx` module, built with the core boop
All boop feedback lives in `src/fx/BoopFx.js`, which has one entry point, `play(scene, sprite, point, streak)`. It is built in the same task group as the hitbox, so the Dec 4 prototype already feels good. The parts are:
- **Squish and tilt:** a Phaser tween on `scaleX`/`scaleY` (squash about 15%, then `Elastic.Out` back) plus `angle` ±8°. Running tweens on the sprite are stopped first and restart from the current pose, so rapid boops don't snap.
- **Particles:** one pre-made `ParticleEmitter` with heart and sparkle frames, using `explode(n, x, y)`, where `n` grows with the streak.
- **Word pop:** a pool of reused "boop!"/"achoo!" text objects that float up and fade out.
- **Hit-stop:** movement is skipped for about 60 ms. It is not a global time scale, so the round timer is unaffected.
- **Haptics:** `navigator.vibrate?.(15)`. iOS Safari has no Vibration API, so it silently does nothing there.
- **Sound:** `sound.play('boop', { detune })`, with ±8% random variation plus about +100 cents per streak step, capped at 5.
- **Reduced motion:** `matchMedia('(prefers-reduced-motion: reduce)')` turns off the tilt, shake, and hit-stop and shrinks the burst.
- **Tunables:** squash amount, tilt, hit-stop length, particle counts, sneeze chance (1/10), and streak cap all live in `config.js`, so they can be tuned while playing.
- *Alternative:* adding effects after beta. This was rejected because the feel of the boop is what makes the game worth replaying, so it is tuned from the first build.

### Movement: a bouncing velocity vector
The dog moves at a constant speed in its current direction and reflects off the play-area bounds, which are inset so the photo stays fully visible. The play area sits below the HUD strip. The direction gets a small random nudge after each boop so the path is not predictable. Speed is `lerp(startSpeed, endSpeed, elapsed/30s)`, in CSS px per second scaled to the screen width.
- *Alternative:* tweening between random points. This was rejected because the speed is harder to control steadily.

### Tunables in `src/config.js`
`ROUND_SECONDS = 30`, `START_SPEED`, `END_SPEED`, `PHOTO_SWAP_CHANCE`, `MIN_HITBOX_PX = 44`, `RESULTS_TAP_GUARD_MS = 500`, `MUSIC_MAX_RATE`. The starting guesses are a start speed of 0.25 screen widths per second and an end speed of 0.9, both settled after playtesting (see Open Questions). Amanda's first playtest (Dec 2) lowered the end speed to 0.7.

### Timer on the game clock
The countdown uses Phaser's `time` and `this.game.events` `hidden`/`visible` handlers to pause and resume the scene. Phaser's clock stops while the game is paused, so the round resumes with the right time left.

### Scale: `Phaser.Scale.FIT` on a 720 × 1280 portrait design canvas, `autoCenter: CENTER_BOTH`
This gives one layout for every phone, with letterboxing on desktop. Hitbox sizes in CSS pixels are converted with `scale.displayScale`.

### Bring your own dog: everything stays on the device
- **Picking a photo:** `<input type="file" accept="image/*">`, with no `capture` attribute, so phones offer both the library and the camera. iOS converts HEIC to JPEG when the photo is picked.
- **Cleaning the photo:** `createImageBitmap(file, { imageOrientation: 'from-image' })` decodes the photo the right way up. It is then drawn to a canvas at most 720 px on the long side and saved with `canvas.toBlob('image/webp', 0.8)` (JPEG on browsers without WebP encoding). Re-encoding from pixels drops all EXIF data, including GPS. The original `File` is released and never stored.
- **Storage:** IndexedDB holds `{ id, name, photos: [{ blob, nose }] , createdAt }` per dog, through a small wrapper (`idb-keyval`, about 600 B, or about 40 lines written by hand). At startup the blobs become `blob:` URLs and are added with `textures.addImage`. CSP already allows `img-src blob:`.
- **One model:** `loadRoster()` merges `dogs.json` with the dogs from IndexedDB into one list in the same shape, and runs the same validation on both. Sprint never knows where a dog came from.
- **NoseMarkScene:** shows the photo fitted to the screen. A tap places the nose circle, a slider sets its size (with the 44 px minimum), and "Try it" runs `isBoop` live. The scene is reused for the built-in dogs (see the nose data decision above).
- **Names:** limited to 20 characters and drawn only with Phaser `Text`, never `innerHTML`.
- **Crop:** after picking, the player drags and pinches a crop frame so the dog fills the picture. The crop happens before re-encoding, so the stored image is the cropped one. This is the reliable path and always ships.
- **Remove background (optional, loaded only when used):** a "Remove background" button runs MediaPipe's Image Segmenter (Apache-2.0) on the cropped photo in the browser and shows the cut-out with an "Undo" option. The model and WebAssembly files are hosted on our own site and downloaded only when a player taps the button, so they are not part of the first load. WebAssembly needs `'wasm-unsafe-eval'` in the CSP's `script-src`, which allows compiling WebAssembly but not JavaScript `eval`. If the model fails to load or the result looks wrong, the player keeps the cropped photo.
- **Limits:** 5 dogs with 1 photo each, at about 60–100 KB per photo. Quota errors are caught and shown to the player.
- *Alternative:* upload photos to a server or Cloudinary. This was rejected for the beta because it needs accounts, moderation (people will upload things that aren't dogs), storage costs, and privacy handling for photos taken in homes.

### Audio
The game uses Phaser's WebAudio sound manager, which unlocks on the first pointer input (the tap on Tek). The mute state is kept in `localStorage` under `boopity.muted`. Music is optional: Preload checks whether the file is in the manifest, and Sprint sets `music.rate` from the speed fraction.

### Built-in dogs are cut-outs
Tek and Snorri are shown as background-removed cut-outs, not rectangular photos. Amanda makes each cut-out in Photoshop (Remove Background, then touch-up) and exports a transparent PNG into `raw-photos/<dog>/`. Photoshop handles fur edges better than automatic tools, and Amanda chooses and checks every photo. The nose is marked after processing, on the final trimmed image, so the nose fractions match what is shipped.
- *Alternative:* macOS subject lifting from a script. This was rejected for the built-in dogs because its fur edges are rougher; it is fine as a quick stand-in.

### Assets pipeline
Raw photos and cut-outs stay outside the repository in `raw-photos/` (gitignored). A script, `npm run photos`, converts HEIC with macOS `sips` (sharp's prebuilt binaries can't read HEIC), applies the EXIF orientation, trims transparent margins from cut-outs, resizes to at most 720 px on the long side, converts to WebP at quality 80 (keeping transparency), and strips all metadata. It then writes the results to `public/assets/dogs/`. A test checks that no committed image has EXIF data.

### Deploy: GitHub Actions → GitHub Pages
The workflow runs `npm ci && npm test && npm run build` and uploads `dist/`. Vite's `base` is set to the repository path. The CSP is a `<meta http-equiv="Content-Security-Policy">` tag in `index.html`, because Pages cannot set headers: `default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self'`. If on-device background removal ships, `script-src` becomes `'self' 'wasm-unsafe-eval'`, and `worker-src 'self' blob:` is added if the segmenter needs a worker. Every script, model and WebAssembly file is still served from our own origin.

### Tests
Vitest covers the pure logic: `isBoop`, the speed curve, `dogs.json` validation, and the score and timer state. Manual phone checks follow each spec's scenarios.

## Risks / Trade-offs

- [The nose is too small or moves too fast to tap] → The 44 px minimum hitbox, tunable speeds, and playtester feedback.
- [iOS audio stays silent] → Start only on a tap and test on a real iPhone before Dec 4.
- [Pages CSP via a meta tag is weaker than a header (no `frame-ancestors`)] → This is acceptable for a static game with no user data. Move to Netlify headers if it is ever needed.
- [Phaser makes the load heavy (~1 MB minified)] → Use WebP photos and a 3 MB budget for the first load, checked before beta. The budget covers what a playtester downloads before they can play. The optional background-removal model is downloaded only when a player asks for it, so it does not count toward the budget.
- [Too many effects make the screen noisy or hurt the frame rate on older phones] → Use pooled particles and text, cap the burst size, and check 60 fps on a mid-range Android.
- [Scope slips past Dec 10] → Music stays a stretch goal. The order is boop → Sprint → deploy → screens → polish.
- [BYOD adds about 4–6 hours to a 12–16 hour budget, plus crop and background removal, so Dec 10 is at risk] → Build it right after Sprint works, in this order: pick, crop, mark, play; then naming, saving, and deleting; then background removal. If time runs out, cut music and background polish first, then background removal. Crop always ships.
- [Automatic background removal gives rough edges on fur] → The player sees the result and can undo it. The cropped photo is always a valid fallback.
- [Private browsing or iOS storage eviction deletes saved dogs] → Accept this for the beta and tell the player in one line that dogs are saved on this device only.
- [Odd photos (HEIC on desktop, very large panoramas)] → Show a friendly error message, and don't stop the game working.
- [Snorri's photos are not edited in time] → Tek alone still meets the prototype goal. Snorri is a beta item.

## Migration Plan

This is the first version, so there is nothing to migrate. To roll back, re-run the Pages workflow on an earlier commit.

## Open Questions

- What start and end speeds work best? These will be tuned from playtests; the defaults are in `config.js`.
- Should the background be photographed or a tiled pattern? The beta ships one simple background either way.
- Which font is used for the title logo? It must use an OFL or similarly licensed font.
- Who are the 3 playtesters?
- Should player dogs allow more than one photo? The beta allows one, and more photos would make the photo swap work for them.
- Should Dec 10 hold now that BYOD is in the beta?
