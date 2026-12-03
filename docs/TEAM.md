# Boopity Booper: team charter (sprint-mode-beta)

**Lead:** Claude, senior software game developer. Claude owns `src/main.js`, `src/scenes/Boot.js`, `src/scenes/Preload.js`, `src/ui.js`, `src/byod/runtime.js` and `src/data/*`. Claude integrates and reviews everything.
**Design lead and product owner:** Amanda. She chooses every font, colour, layout, background, photo and sound. Designers **propose shortlists and stop**: placeholders are fine, but they must be clearly labelled. Amanda is also closely involved in testing.

Planning docs (read these first): `openspec/changes/sprint-mode-beta/` (`proposal.md`, `design.md`, `specs/*/spec.md`, `tasks.md`).

## Ground rules
- Phaser **3.90** (not 4), plain JavaScript ES modules, Vite, Vitest. Run with `npm run dev`, `npm test` and `npm run build`.
- **Edit only the files you own** (table below). If you need a change in someone else's file, write it under "Requests to the lead" in your final report.
- `src/config.js` is shared. You may **add** constants in a block with a comment naming your role. Don't change existing values: the game designer recommends value changes, and the lead applies them.
- Pure logic goes in small modules with Vitest tests in `tests/`. Phaser scenes stay thin.
- Never use `innerHTML`, `eval` or `new Function`, and never load anything from another origin. All player text is drawn with Phaser `Text`. Nothing the player adds ever goes over the network.
- Tap targets are at least 44 CSS px **on the smallest phone**. FIT scales by height in Safari, so an iPhone SE gets only about 0.43 CSS px per game px. Size hit areas at runtime: `Math.max(designSize, 46 * cssToGame(scene))`. `addButton` already does this.
- Respect `prefersReducedMotion()` from `src/ui.js`.
- Don't tick boxes in `tasks.md`. The lead does that after review.
- Don't commit, push, or install packages without listing them in your report. Exception: the BYOD engineer may add `@mediapipe/tasks-vision`.

## Who owns what
| Role | Files |
|---|---|
| Game designer | `docs/design/game-feel.md` (recommendations and playtest script). No code. |
| Graphic / UI designer | `src/palette.js`, `src/art/**`, `design/**` (option previews for Amanda) |
| Gameplay engineer | `src/scenes/Sprint.js`, `src/fx/**`, `tests/fx*.test.js`, `tests/sprint*.test.js` |
| UI engineer | `src/scenes/Start.js`, `src/scenes/Results.js`, `src/scenes/Hud.js`, `src/logic/ui-*.js`, `tests/ui-*.test.js` |
| Photo / BYOD engineer | `src/scenes/PhotoCrop.js`, `src/scenes/NoseMark.js`, `src/byod/**` (except `runtime.js`), `public/vendor/mediapipe/**`, `tests/byod-*.test.js`, `tests/photo.test.js`, `tests/store.test.js` |
| Cybersecurity engineer | `docs/security.md`, `tests/security*.test.js`. CSP changes go to the lead as a request. |
| DevOps engineer | `.github/workflows/**`, `vite.config.js`, `scripts/check-size.mjs`, `package.json` scripts, `docs/deploy.md` |
| QA / accessibility engineer | `docs/testing/**` (Amanda's device checklists), `tests/qa-*.test.js` |

## Contracts between scenes
Scene keys: `Boot`, `Preload`, `Start`, `Sprint`, `Results`, `PhotoCrop`, `NoseMark` and `Hud`. Hud is always running, on top.

- **Roster:** `this.registry.get('roster')` is an array of `{ id, name, source: 'built-in'|'device', photos: [{ key, nose: {x,y,r} }] }`. Every `photo.key` is already a loaded texture. Call `await refreshRoster(scene)` (`src/byod/runtime.js`) after saving or deleting a player dog. Use `chooseDog(dogs, selection)` and `nextPhotoIndex` from `src/data/roster.js`.
- **Selection:** a dog id (`'tek'`, `'user:<id>'`) or `'random'`, stored in localStorage under `STORAGE_DOG`.
- `Start` → `scene.start('Sprint', { selection })`
- `Sprint` → `scene.start('Results', { dogName, score, selection })`
- `Results` → `scene.start('Sprint', { selection })` or `scene.start('Start')`
- `Start` "Add your dog" → `openPhotoPicker(scene, { onError(message) })` from `src/byod/addDog.js` (BYOD engineer). It must call `input.click()` **synchronously** inside the tap handler (an iOS rule). When it succeeds it starts `PhotoCrop`. The 5-dog limit check uses the roster count (synchronous) before opening the picker.
- `PhotoCrop` → `NoseMark` → on save: `scene.start('Start', { toast: '<name> is saved on this device', select: 'user:<id>' })`. On cancel: `scene.start('Start')`.
- `Start` accepts optional `{ toast, select }` data.
- **Hud:** `this.scene.get('Hud').isOver(pointer)` returns true when a tap is on the mute button. Sprint and NoseMark ignore those taps. Mute is stored under `STORAGE_MUTED` and applied through `this.sound.mute`.
- **BoopFx** (`src/fx/BoopFx.js`): `const fx = new BoopFx(scene)`. `fx.play(sprite, point, streakLevel, { sneeze })` returns `{ hitStopMs }`, and `fx.miss(point)` shows the light miss cue. NoseMark's "Try it" mode uses the same class.
- **Hit test:** `isBoop(pointer, sprite, nose, { minHitboxCss: MIN_HITBOX_PX, cssToGame: cssToGame(scene) })` from `src/logic/hitbox.js`.
- **Textures:** `bg-tile` (from `src/art/background.js`), `logo`, `px`, and audio `boop` and `sneeze`. BoopFx makes its own particle texture if it's missing.
