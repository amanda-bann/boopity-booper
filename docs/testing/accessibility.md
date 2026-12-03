# Accessibility audit: Boopity Booper beta (sprint-mode-beta)

Audited **Dec 2, 2026** against the specs, `docs/TEAM.md` and **WCAG 2.2 AA**, using the code as it stood that day. Sprint, Results and Hud are built; Start and PhotoCrop are in progress; NoseMark (where the name input will live) is still a stub. Re-check the open items when those scenes land.

## Scope and approach

Boopity Booper is a 30-second real-time tap game drawn on a `<canvas>`. Some WCAG criteria apply to it fully (contrast, target size, motion, not relying on sound, the one real form field). Others have a legitimate "essential" exception for a timed reflex game (2.2.1 Timing Adjustable, 2.2.2 Pause/Stop/Hide for the moving dog). Others need DOM semantics that a canvas game doesn't have (screen-reader access, keyboard play). The proposal puts the extra accessibility options under "Later", so the last group is listed under [Later (out of scope)](#later-out-of-scope-for-this-change) and not raised as beta defects.

Automated checks live in `tests/qa-a11y.test.js` (target sizes per viewport, text sizes, non-text contrast, reduced-motion detection, storage), `tests/palette.test.js` (text contrast), and the BoopFx reduced-motion tests in `tests/sprint-scene.test.js`. The manual checks are in [device-checklist.md](device-checklist.md) (M-36, M-45, M-55, M-56, M-77, M-78).

## Key fact: how big is a game pixel on a phone?

The canvas is 720 × 1280 game px, scaled with `Phaser.Scale.FIT`. On a phone **in a browser**, the visible area is usually *shorter* than 9:16 because of the browser toolbars, so FIT is limited by **height**, not width. `TEAM.md` assumes 1 CSS px ≈ 2 game px, but that only holds on a 360 × 640 screen with no browser chrome.

| Visible viewport (CSS px) | CSS px per game px | 96 game px → | 100 → | 104 → | 26 px text → | 30 → | 34 → | 38 → |
|---|---|---|---|---|---|---|---|---|
| iPhone SE, Safari, toolbars shown (375 × ~547) | **0.427** | **41.0** | **42.7** | 44.4 | **11.1** | **12.8** | 14.5 | 16.2 |
| Small Android, Chrome (360 × ~560) | 0.438 | 42.0 | 43.8 | 45.5 | 11.4 | 13.1 | 14.9 | 16.6 |
| iPhone 15, Safari (393 × ~659) | 0.515 | 49.4 | 51.5 | 53.5 | 13.4 | 15.4 | 17.5 | 19.6 |
| Pixel 7, Chrome (412 × ~839) | 0.572 | 54.9 | 57.2 | 59.5 | 14.9 | 17.2 | 19.5 | 21.7 |
| iPhone Pro Max, Safari (430 × ~739) | 0.577 | 55.4 | 57.7 | 60.0 | 15.0 | 17.3 | 19.6 | 21.9 |
| Phone in landscape (844 × ~340) | 0.266 | 25.5 | 26.6 | 27.6 | 6.9 | 8.0 | 9.0 | 10.1 |

Because touch scrolling is disabled, Safari's toolbars never collapse, so the iPhone SE row is the **real worst case** for portrait play. The rule of thumb needs to change from 96 game px to **at least 104 game px** for hit areas, or better, to computing it at runtime: `max(drawnHeight, 44 * cssToGame(scene))`.

## Findings

Severity: **High** = should fix before the beta link goes out; **Medium** = fix if time allows, or accept knowingly; **Low** = polish.

| ID | Area (WCAG 2.2) | Finding | Recommendation | Severity |
|---|---|---|---|---|
| A-01 | Target size (2.5.8 AA min 24 px; project rule 44 px, as in 2.5.5 AAA) | Dog-picker chips have a hit zone of `UI_CHIP_H = 100` game px, about **42.7 CSS px** on an iPhone SE. The "Remove" button is 96 + 6 = 102, about **43.6 CSS px**. Both pass WCAG AA (≥ 24) but break the project's own 44 px rule. The mute button (104 → 44.4), the Results buttons (110 + 6 → 49.6) and the default `addButton` (106 → 45.3) pass, but only just. | Raise `UI_CHIP_H` to ≥ 104 and `UI_REMOVE_H` to ≥ 98 (104 for a margin). Update the `TEAM.md` rule from "96 game px" to "104 game px" (gated tests: `QA_BETA=1`). The nose hitbox is fine: it already converts with `cssToGame` at runtime. | High |
| A-02 | Readable text (supports 1.4.4; no fixed WCAG minimum) | On an iPhone SE: footer note `UI_FOOTER_FONT = 26` → **11.1 CSS px**, picker title and speech bubble `30` → **12.8 CSS px**, chip labels `34` → 14.5, toast `34` → 14.5. The footer carries important information ("saved on this device only"). Pinch zoom is disabled (A-03), so players can't enlarge it. | Body text ≥ **38 game px** (about 16 CSS px worst case), and nothing under **33 game px** (about 14 CSS px). Concretely: footer 34, picker title 36, bubble 34, toast 38. The score (128) and button labels (38–44) are fine. | High |
| A-03 | Resize text (1.4.4) / zoom | `index.html` sets `maximum-scale=1, user-scalable=no` and `touch-action: none`, which turns off pinch zoom. This is a deliberate trade-off (the spec requires that a double tap doesn't zoom). iOS Safari partly ignores `user-scalable=no`. | Accept it as a documented exception for the game canvas, and compensate with A-02. M-05 checks that double tap and pinch don't break play. | Accepted |
| A-04 | Contrast, text (1.4.3) | All five `TEXT_PAIRS` pass 4.5:1 (plum on lavender 10.3, gold 8.1, white 13.1, pink-soft 8.9). | Keep every text colour in `TEXT_PAIRS`, so any new pair gets tested. **Never** use these combinations for text or icons: gold on lavender (1.28), pink on lavender (1.90), white on pink (2.41), white on gold (1.63). | Pass |
| A-05 | Contrast, non-text and state (1.4.11, 1.4.1 Use of Colour) | The **selected chip** is shown by a pink-soft fill against white (contrast between those two fills is only **1.48:1**). If colour is the only difference, it fails both 1.4.1 and 1.4.11. The mute icon is fine: muted shows a cross and unmuted shows sound waves, so it's not colour-only. | Give the selected chip a second cue: a thicker plum outline (≥ 4 game px) and/or a check mark. Also announce it through the "Random/Tek/…" chip label, for example "✓ Tek" (a drawn shape is fine too). | High |
| A-06 | Word pop and particles over the photo (1.4.11) | "boop!" and "achoo!" float over a photo and a patterned background with no guaranteed contrast. They're feedback, not essential information (the score changes too), so this is a feel issue, not a strict failure. | Draw word pops in plum with a white stroke (≥ 6 game px), or white with a plum stroke, so they read on any photo. | Low |
| A-07 | Motion (2.3.3 AAA, good practice; spec: nose-boop "Reduced motion") | BoopFx honours `prefers-reduced-motion` (no tilt, shake or hit-stop, smaller burst), and unit tests cover it. Start reads `prefersReducedMotion()` too. Not covered by the spec: Tek's pop-up bounce on the start screen, the Results button fade, the toast fade, and any background scroll. | Under reduced motion: Tek fades in and out with no scale bounce or overshoot, and stays put longer (about 2× `TEK_POPUP_MS`). Keep fades. Don't add screen shake anywhere else. M-55/M-56 check the boop part. | Medium |
| A-08 | Flashing (2.3.1) | Bursts are small, short and in the palette's soft colours, and nothing flashes full-screen. | No action. Never add a full-screen white flash for the end of the round or for the streak. | Pass |
| A-09 | Not relying on sound (1.3.3, game accessibility) | Every sound has a visual match: boop → squish, "boop!" and hearts; sneeze → "achoo!" and a shake; miss → ring and puff; end → the Results screen. Haptics are extra (and absent on iOS). The game is fully playable muted (M-77). | Keep this rule for any new sound. If a "last 5 seconds" sound is ever added, add a visual one too (for example, the timer turns pink). | Pass |
| A-10 | Name input (1.3.1, 2.4.6, 3.3.2, 4.1.2, 2.4.11 Focus Not Obscured) | The name field is the game's only real form control. NoseMark is still a stub, so this can't be audited yet. Risks: an unlabelled field (only a placeholder), iOS zooming in when a field is under 16 px, and the Android keyboard covering the field (FIT re-scales when the viewport shrinks). | Use a DOM `<input type="text">` with a **visible** label ("Your dog's name") linked by `<label for>` or `aria-labelledby`, not just a placeholder. Add `maxlength="20"`, `autocomplete="off"`, `autocapitalize="words"`, `spellcheck="false"`, `enterkeyhint="done"`, and **font-size ≥ 16 CSS px**. Use "Your dog" as the placeholder and let `cleanName` apply it, so the player doesn't have to delete a pre-filled value. Make sure it isn't covered by the on-screen keyboard (M-45 on iPhone, M-61 on Android). | High (when built) |
| A-11 | Messages that disappear (2.2.1 Timing Adjustable; 4.1.3 Status Messages) | `toast()` fades out after 2.6 s. Error messages ("That photo didn't work — try another", "You have 5 dogs saved. Remove one first.", "Your device is out of space…") can disappear before a slow reader finishes. They aren't announced to assistive technology either (4.1.3, see Later). | Error toasts stay for at least 5 s, or until the next tap. Keep success toasts at 2.6 s. | Medium |
| A-12 | Dragging movements (2.5.7, new in 2.2) | The crop step uses drag and pinch, and the nose size uses a slider. 2.5.7 requires a single-pointer alternative to dragging. `crop.js` already has `zoomRect`, and the nose is placed by tapping (fine). | Give crop **+ / − zoom buttons**, and make sure "Continue" works with the default crop (a sensible centred crop), so dragging is never *required*. Give the nose-size slider **− / + buttons**, or make tapping the track jump to that position. | Medium |
| A-13 | Pointer cancellation (2.5.2) | `addButton` and the mute button act on `pointerup`, after a matching `pointerdown`, so sliding off cancels. Boops fire on `pointerdown`, which is essential for a reflex game (allowed exception). | Make sure Tek's start tap and the chips also act on `pointerup`, so a mis-tap can be cancelled by sliding off. | Low |
| A-14 | Timing (2.2.1) and moving content (2.2.2) | The 30 s round and the moving dog are the game itself, so the "essential" exception applies. Switching apps pauses the round (M-09). The 500 ms Results guard blocks input only briefly and doesn't hide content. | No action for beta. Chill mode (Later) is the real fix for players who can't keep up. | Pass (exception) |
| A-15 | Orientation (1.3.4) | Landscape isn't locked. FIT still works, but everything shrinks to about 27 % (buttons about 28 CSS px, text about 7–10 CSS px). That passes 2.5.8's 24 px minimum but isn't usable. | Show a simple "Turn your phone upright to play" overlay in landscape on touch devices (not on desktop). | Low |
| A-16 | Page title, language (2.4.2, 3.1.1) | `<title>Boopity Booper</title>` and `<html lang="en">` are present. | No action. | Pass |
| A-17 | Delete confirmation (3.3.4 Error Prevention, good practice) | Removing a dog uses the native `window.confirm("Remove <name> from this device?")`. It's accessible, keyboard-friendly and screen-reader friendly, and the name is plain text. | No action. | Pass |
| A-18 | Native photo picker | `<input type="file" accept="image/*">` with no `capture`, opened from a tap. The OS picker brings its own accessibility. | No action. | Pass |

### Summary for the lead

Fix before Dec 10: **A-01** (chip and Remove sizes), **A-02** (text sizes), **A-05** (selected chip needs more than colour), and **A-10** (name input label and size, when NoseMark is built). Worth doing if time allows: A-07, A-11, A-12.

## How Amanda can spot-check accessibility (all in the device checklist)
- **M-36:** the mute button is on every screen and big enough to hit.
- **M-45, M-61:** the name field is labelled, the page doesn't zoom, and the keyboard doesn't cover it.
- **M-55, M-56:** reduced motion on iPhone and Android.
- **M-77:** a full round with sound off.
- **M-78:** read all the text at arm's length on the smallest phone you have.

## Later (out of scope for this change)

The proposal defers "the extra accessibility options listed under 'Later'". That list isn't in this change folder, so this is what I recommend it contains, roughly in order of value:

1. **Chill mode** (already planned): no timer, a slower dog. The biggest single improvement for players with motor or cognitive disabilities. It's also the fix for 2.2.1 beyond the "essential" exception.
2. **Bigger nose / slower dog settings**: a hitbox-size multiplier and a speed multiplier (both already config values).
3. **Keyboard and switch play on desktop (2.1.1)**: for example, Space boops when the pointer-free "auto-aim" is on the nose, or a one-switch mode that freezes the dog briefly.
4. **Screen-reader basics (1.1.1, 4.1.2, 4.1.3)**: an accessible name for the canvas ("Boopity Booper game"), a visually hidden live region that announces the score at the end of the round and every toast, and real DOM buttons mirrored for Start, Results and mute.
5. **Remembered motion and sound settings in-game**: a reduced-motion toggle independent of the OS, and separate volume for music and effects.
6. **Left-handed layout**: an option to put mute on the left.
7. **High-contrast theme**: a plum background with white text, and outlines on every sprite.
