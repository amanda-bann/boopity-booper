## 1. Setup

- [x] 1.1 Scaffold Phaser 3 + Vite project, add Vitest, `.gitignore` (raw photos, `node_modules`, `.env`)
- [ ] 1.2 Create GitHub repo and push initial commit
- [x] 1.3 Add `src/config.js` with all tunables (round length, speeds, hitbox min, tap guard, music rate)
- [x] 1.4 Set Phaser scale config: 720×1280 portrait, FIT, centred; viewport meta + `touch-action: none`

## 2. Dog data and photo pipeline

- [x] 2.1 Write `npm run photos` script (sharp: resize ≤720 px, WebP q80, strip all metadata)
- [x] 2.2 Process Tek cut-outs (3–8, Photoshop PNGs from Amanda) into `public/assets/dogs/`
- [x] 2.3 Create `src/data/dogs.json` with Tek entries, owner, consent flag
- [x] 2.4 Implement + unit-test dogs.json validation (missing nose, out-of-range values, consent false)
- [x] 2.5 Add test that no committed image contains EXIF/GPS data
- [x] 2.6 Photos script: HEIC via `sips`, keep transparency, trim transparent margins of cut-outs

## 3. Core boop (nose-boop)

- [x] 3.1 Implement + unit-test `isBoop(pointer, sprite, nose)` with 44 CSS px minimum radius
- [x] 3.2 Boot and Preload scenes: load dogs.json, assets, run validation
- [x] 3.3 Dog sprite with bouncing movement inside the inset play area
- [x] 3.4 Single `pointerdown` handler classifying boop vs miss
- [x] 3.5 BoopFx: squish-and-spring + random tilt, restarting smoothly on rapid boops
- [x] 3.6 BoopFx: heart/sparkle particle burst + pooled "boop!" word pop at tap point
- [x] 3.7 BoopFx: ~60 ms hit-stop on movement only, haptic pulse via `navigator.vibrate` where supported
- [x] 3.8 Placeholder boop sound with ±8% pitch variation (final sound in group 8)
- [x] 3.9 Streak: bigger burst + rising pitch up to 5, reset on miss or new round; unit-test it never touches score
- [x] 3.10 Rare sneeze (1 in 25): shake + "achoo!" + sneeze sound, scores normally
- [x] 3.11 Reduced-motion mode: no tilt/shake/hit-stop, smaller burst
- [x] 3.12 Light miss cue with no score change
- [ ] 3.13 Tune effect values in config.js by playing on a real phone; check 60 fps on a mid-range Android

## 4. Sprint mode

- [x] 4.1 Sprint scene: 30-second countdown and score HUD
- [x] 4.2 Implement + unit-test speed curve (lerp start→end, never decreasing)
- [x] 4.3 Photo swap after boop with direction nudge
- [x] 4.4 Pause/resume on page hidden/visible
- [x] 4.5 End of round: ignore taps, hand `{dogName, score}` to Results

## 5. Prototype deploy (target Fri Dec 4)

- [x] 5.1 Set Vite `base` for the repo path
- [x] 5.2 GitHub Actions workflow: `npm ci`, `npm test`, `npm run build`, deploy `dist/` to Pages
- [ ] 5.3 Verify the public link plays a round on a real phone

## 6. Bring your own dog

- [x] 6.1 NoseMarkScene: fit photo, tap to place nose circle, size slider (44 px min), "Try it" live boop test
- [x] 6.2 Dev-only "export JSON" in NoseMarkScene; record Tek's nose positions with it
- [x] 6.3 Photo intake: file input (library + camera), decode with orientation, resize ≤720 px, re-encode WebP/JPEG; friendly error on failure
- [x] 6.4 Unit-test that re-encoded output has no EXIF/GPS and correct orientation
- [x] 6.4a Crop step: drag/pinch a frame before nose marking; crop applied before re-encoding
- [x] 6.5 IndexedDB store: save, load, delete; 5-dog limit; quota error message
- [x] 6.6 `loadRoster()` merging dogs.json + device dogs through the same validation
- [x] 6.7 Name input (≤20 chars, default "Your dog", rendered as plain text)
- [ ] 6.8 Verify on iPhone and Android: camera photo, library photo, reload keeps dog, no network request carries the photo
- [x] 6.9 Optional "Remove background": MediaPipe Image Segmenter, self-hosted, loaded only on tap; Undo; fallback to the cropped photo; CSP `'wasm-unsafe-eval'`
- [ ] 6.10 (Deferred: beta is crop-only, button hidden by `BG_REMOVE_ENABLED`) Verify background removal on real dog photos on iPhone and Android; confirm nothing downloads until tapped

## 7. Screens

- [x] 7.1 Start scene: title logo image, Tek whack-a-mole pop-ups with speech bubble, avoiding the logo
- [x] 7.2 Dog picker (built-in dogs, player dogs, Random default, last choice remembered) + "Add your dog" button + delete
- [x] 7.3 Tap Tek starts Sprint with the selected dog; other taps do nothing
- [x] 7.4 Results scene: "N boops" + dog name, Play again and Home buttons (≥44 px)
- [x] 7.5 500 ms tap guard on Results buttons

## 8. Snorri and audio

- [x] 8.1 Confirm Snorri consent; process 3–8 cut-outs and record noses in dogs.json
- [ ] 8.2 Final boop and sneeze sound effects, replacing the placeholders
- [x] 8.3 HudScene mute button on all screens, persisted in localStorage, not counted as a tap
- [ ] 8.4 Verify audio unlocks after first tap on iOS Safari and Android Chrome
- [ ] 8.5 (Stretch) Chiptune Mountain King track in BeepBox; rate follows speed; game runs fine without it

## 9. Look and feel

- [ ] 9.1 Lavender/gold/pink palette constants; HUD and button styling
- [x] 9.2 Check text contrast meets WCAG AA (4.5:1)
- [ ] 9.3 Add one simple background
- [ ] 9.4 Confirm title-logo font licence allows published use

## 10. Security and release (target Thu Dec 10)

- [x] 10.1 Add CSP meta tag; confirm game still loads with no console CSP errors
- [x] 10.2 `npm audit` with no high/critical issues; no secrets in repo; no trackers
- [x] 10.3 Check first-load transfer size is under 3 MB
- [ ] 10.4 Test on iPhone, Android and desktop against each spec's scenarios; fix bugs
- [ ] 10.5 Send beta link to 3 playtesters
