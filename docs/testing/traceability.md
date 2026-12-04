# Traceability: spec scenarios → how they're verified

Change: `openspec/changes/sprint-mode-beta`. Snapshot taken **Dec 2, 2026** while the scenes were still being built. Re-check it before Dec 10.

**How to read this:**
- **Automated** means a Vitest test in `tests/` checks the scenario's core rule. Test names are given as `file > describe > it`. Many of these also have a manual step (`M-xx`), because "it works in the logic" and "it feels right on a real iPhone" are different questions.
- **Manual** means it can only really be judged on a device (audio, zoom, layout, the photo picker, the network). Some pure logic behind it may still be unit tested, and that's listed too.
- **Gap** means nothing verifies it yet.
- Manual step IDs (`M-xx`) are in [device-checklist.md](device-checklist.md).
- `[QA_BETA]` marks a release-gate test. It is skipped in a normal `npm test` and runs with `QA_BETA=1 npm test`. Run that before sending the beta link.

## Summary

| Spec | Scenarios | Automated | Manual | Gap |
|---|---|---|---|---|
| nose-boop | 15 | 13 | 2 | 0 |
| sprint-mode | 7 | 7 | 0 | 0 |
| start-screen | 7 | 2 | 5 | 0 |
| results-screen | 4 | 3 | 1 | 0 |
| dog-roster | 7 | 7 | 0 | 0 |
| game-audio | 6 | 3 | 3 | 0 |
| bring-your-own-dog | 15 | 6 | 9 | 0 |
| web-deployment | 6 | 3 | 3 | 0 |
| **Total** | **67** | **44** | **23** | **0** |

No scenario is completely unverified. But these spots are weaker than the table makes them look:
1. **Two "automated" roster scenarios fail their beta gate today.** Snorri isn't in `dogs.json` yet, and the Tek photos are opaque placeholders, not cut-outs. They pass only once task 2.2 and task 8.1 land.
2. **Start screen, Hud (mute) and the BYOD scenes have no scene-level tests** (Sprint does, in `sprint-scene.test.js`). Their checks are Amanda's manual steps plus a few pure helpers.
3. **`src/byod/crop.js`, `mask.js`, `netguard.js` and `removeBg.js` have no tests yet.** We expect the BYOD engineer's `tests/byod-*.test.js` to cover them.
4. **"Not part of the first load" and "first-load size"** are checked by `npm run size` (`scripts/check-size.mjs`) in CI, not by Vitest, plus M-20, M-65 and M-66.

## nose-boop

| Requirement | Scenario | Verified by | Status |
|---|---|---|---|
| Dog photo moves around the play area | Dog stays on screen | `sprint-motion.test.js > stepBounce > a long random walk never leaves the bounds`; `sprint-scene.test.js > Sprint scene > the dog keeps moving and stays fully visible for a whole round`; `qa-a11y.test.js > spec values pinned in config.js > the dog box fits inside the play area below the HUD`; M-07 | automated |
| Dog photo moves around the play area | Movement speed is driven by the round | `speed.test.js > speedAt > starts at the start speed and ends at the end speed` (curve only); M-07 | manual |
| Only a tap on the nose counts as a boop | Tap on the nose | `hitbox.test.js > isBoop > counts a tap on the nose`; `sprint-scene.test.js > Sprint scene > a nose tap scores 1 and plays the fx; a miss does not score`; M-03 | automated |
| Only a tap on the nose counts as a boop | Tap on the dog but not the nose | `hitbox.test.js > isBoop > misses an ear, the body, and the background`; `sprint-scene.test.js > … a nose tap scores 1 …; a miss does not score`; M-04 | automated |
| Only a tap on the nose counts as a boop | Hitbox tracks a moving dog | `hitbox.test.js > isBoop > tracks a moved dog`, `noseCentre > follows rotation`, `noseCentre > follows squish`; M-07 | automated |
| Nose hitbox is forgiving on phones | Small nose on a small screen | `hitbox.test.js > 44 CSS px minimum hitbox > *` (3 tests); `qa-a11y.test.js > WCAG 2.5.8 target size … > nose hitbox minimum on <viewport> converts to at least 44 CSS px` (5 viewports) | automated |
| Satisfying boop effects | Boop feedback | `sprint-scene.test.js > BoopFx > a boop squishes, bursts, pops a word, plays a detuned sound and buzzes`; `fx-juice.test.js > effect timing budget > every effect finishes within 400 ms`; M-03 (feel) | automated |
| Satisfying boop effects | Rapid boops | `sprint-scene.test.js > BoopFx > rapid boops stop the running tweens and each get their own pop and burst`; M-05 | automated |
| Satisfying boop effects | Device without vibration | `sprint-scene.test.js > BoopFx > no Vibration API, a throwing vibrate, or missing audio never throws`; M-03 (iPhone) | automated |
| Boop effects build with a streak | Streak of 5 | `round.test.js > streak > a streak of 5 reaches the cap and the score is exactly 5`; `sprint-scene.test.js > BoopFx > streak 5: biggest burst and highest pitch`; `fx-juice.test.js > burstCount > grows from 6 to 10 …`; M-06 | automated |
| Boop effects build with a streak | Miss resets the streak | `round.test.js > streak > a miss resets to the base level`; M-06 | automated |
| Rare sneeze | Sneeze | `sprint-scene.test.js > BoopFx > sneeze: achoo!, sneeze sound, a shake and no tilt`; `round.test.js > sneezeSpacing > *`. Manual: `?sneeze` makes every boop sneeze; in normal play the first sneeze comes on boop 9-13. | automated |
| Reduced motion is respected | Reduced motion on | `sprint-scene.test.js > BoopFx > reduced motion: squish and word stay; no tilt, shake or hit-stop; small burst`; `fx-juice.test.js > burstCount > is small and flat under reduced motion`; `qa-a11y.test.js > prefersReducedMotion() > *`; M-55, M-56 | automated |
| Misses are not punished | Miss during a round | `round.test.js > RoundState > a miss never changes the score or ends the round`; M-04 | automated |
| Each tap counts once | Touch device sends a synthetic click | M-05 (a double tap gives +2, not +4), M-19 (one click gives +1). This depends on Phaser's pointer handling and can't be unit tested. | manual |

## sprint-mode

| Requirement | Scenario | Verified by | Status |
|---|---|---|---|
| 30-second round | Round starts | `round.test.js > RoundState > starts at 30 with score 0`; `sprint-scene.test.js > Sprint scene > starts at 30 with score 0, dog fitted and fully visible below the HUD`; M-07 | automated |
| 30-second round | Round ends | `sprint-scene.test.js > Sprint scene > ends at 0, ignores later taps, and hands the score to Results once`; `qa-round.test.js > sprint-mode: round ends > ends exactly once at 30 s and ignores every tap after that`; `round.test.js > RoundState > ignores taps after the round ends`; M-12 | automated |
| Scoring | Score increments | `round.test.js > RoundState > each boop adds exactly 1`; `sprint-scene.test.js > … a nose tap scores 1 …`; M-03 | automated |
| Dog speeds up as the round goes on | Speed at start and end | `speed.test.js > speedAt > starts at the start speed and ends at the end speed`, `> is close to the end speed with 1 second left` | automated |
| Dog speeds up as the round goes on | Speed only rises | `speed.test.js > speedAt > never decreases, and is clamped outside the round`; M-07 | automated |
| Photo changes during a round | Photo swap after a boop | `sprint-scene.test.js > Sprint scene > photo swap keeps the nose in place and switches the hitbox at once`; `roster.test.js > nextPhotoIndex > *`; `sprint-motion.test.js > placeForNose > *`; M-08 | automated |
| Round pauses when the tab is hidden | Player switches apps mid-round | `qa-round.test.js > sprint-mode: round pauses when the tab is hidden > player switches apps with 12 s left: the timer stops and resumes from 12` (+ 3 related); `sprint-scene.test.js > Sprint scene > pauses on hidden, resumes on visible, and removes listeners on shutdown`; **M-09, M-16 (iPhone app switch and lock are the real risk)** | automated |

## start-screen

| Requirement | Scenario | Verified by | Status |
|---|---|---|---|
| Title logo | Phone portrait | M-01, M-30 | manual |
| Tek pops up to invite play | Tek moves between spots | `ui-layout.test.js > pickSpot (Tek pop-up spots) > always keeps the box on screen and off the logo and picker`, `> pops up in a different spot from the last one`; M-31 | automated |
| Tapping Tek starts the game | Start a round | M-33, M-47 | manual |
| Tapping Tek starts the game | Tap on empty space | M-32 | manual |
| Audio unlocks on the first tap | First boop sound on iOS | M-02, M-33 (iPhone, fresh tab, Ring/Silent switch on Ring) | manual |
| Dog picker | Pick your own dog | `roster.test.js > chooseDog > uses the selected dog`; `ui-screens.test.js > resolveSelection > keeps a dog that still exists`; M-47 | automated |
| Dog picker | First visit | `ui-screens.test.js > resolveSelection > defaults to Random on a first visit`; "Add your dog visible without scrolling" is M-30 | manual |

## results-screen

| Requirement | Scenario | Verified by | Status |
|---|---|---|---|
| Show the final score | Round ends with 23 boops | `ui-screens.test.js > boopsLabel > pluralises` ("23 boops"); M-13 (dog name shown) | automated |
| Play again or go home | Play again | `qa-round.test.js > results-screen: Play again > a new RoundState after a finished round starts at 30 seconds and 0 boops`; `sprint-scene.test.js > … starts at 30 with score 0 …`; M-13 | automated |
| Play again or go home | Back to start | M-14 | manual |
| Guard against accidental taps | Late tap from the round | `ui-screens.test.js > createTapGuard > ignores taps for the first 500 ms`; `qa-a11y.test.js > spec values pinned in config.js > sprint-mode / results-screen` (500 ms); M-12 | automated |

## dog-roster

| Requirement | Scenario | Verified by | Status |
|---|---|---|---|
| Dog data lives in one data file | Adding a photo | `validate.test.js > src/data/dogs.json (build check) > has no invalid entries`, `> every photo file exists in public/`, `> photo keys are unique` | automated |
| Dog data lives in one data file | Invalid entry | `validate.test.js > validateDog > drops a photo with a missing nose and reports it`, `> drops out-of-range values`, `> never throws on junk` | automated |
| Beta roster | Roster at beta | `qa-roster.test.js > dog-roster: dogs.json photo-count bounds and data > <dog> has 3 to 8 photos`; `> beta roster: Tek and Snorri are both present` **[QA_BETA, fails today: no Snorri yet]** | automated |
| Beta roster | Cut-out on the game background | `qa-roster.test.js > … > beta roster: every built-in photo is a cut-out with a transparent background` and `> beta roster: no placeholder photos remain` **[QA_BETA, fails today: placeholders are opaque]**; M-76 | automated |
| Dog chosen for each round | Random dog | `qa-roster.test.js > dog-roster: Random dog uses only one dog for the whole round > *` (3 tests); `roster.test.js > chooseDog > random picks from all dogs`; M-75 | automated |
| One dog model for built-in and player dogs | Player dog passes validation | `roster.test.js > loadRoster > merges built-in and device dogs into one shape`, `> skips an invalid device dog instead of crashing` | automated |
| Owner consent is recorded | Dog without consent | `validate.test.js > validateDog > rejects a dog without consent`; `qa-roster.test.js > … > every image in public/assets/dogs belongs to a consented dog in dogs.json (no orphan photos)`; `qa-roster.test.js > … > every built-in dog records owner consent and an owner` | automated |

## game-audio

| Requirement | Scenario | Verified by | Status |
|---|---|---|---|
| Boop sound | Boop with sound on | `fx-juice.test.js > detuneCents > *`; `sprint-scene.test.js > BoopFx > a boop … plays a detuned sound …`; `qa-a11y.test.js > spec values pinned … > game-audio pitch variation is +/- 8%`; M-02, M-03 (audible) | automated |
| Boop sound | Rapid boops overlap | M-37 (overlap is WebAudio behaviour on a real device) | manual |
| Mute toggle always available | Mute mid-round | `sprint-scene.test.js > Sprint scene > taps on the Hud mute button are ignored` (score part only); M-10, M-36 (audio stops, icon changes, mute isn't a miss) | manual |
| Mute toggle always available | Mute is remembered | `ui-screens.test.js > mute storage > round-trips`; `qa-a11y.test.js > storage helper (Mute is remembered; private mode) > *`; M-11 | automated |
| Sprint music (stretch) | Tempo follows speed | `sprint-scene.test.js > Sprint scene > plays looping music with a rising rate when the track exists`; `sprint-motion.test.js > musicRate > *`; `qa-round.test.js > game-audio: music tempo follows speed > *`; M-79 | automated |
| Sprint music (stretch) | Music missing | Every round today runs without music (`MUSIC_SRC = null`); M-79 | manual |

## bring-your-own-dog

| Requirement | Scenario | Verified by | Status |
|---|---|---|---|
| Add your own dog | Pick a photo on a phone | M-40, M-41, M-48, M-61 | manual |
| Add your own dog | Unsupported or broken file | `photo.test.js > processPhoto > gives a friendly error for files the browser cannot decode`; M-69 (stays on the start screen) | automated |
| Photo never leaves the device | Network check while adding a dog | Static support: `security.test.js > network APIs only in allowlisted files > *`, `> no absolute URLs … > *`, `> Content Security Policy … > connect-src … stays same-origin only`; **M-67, M-72** | manual |
| Photo is cleaned and resized on the device | Phone photo with GPS data | `photo.test.js > fitWithin > fits a 4032x3024 phone photo to 720 on the long side`; `> processPhoto > resizes to at most 720 px and re-encodes as WebP`; `> re-encoding from pixels … > a photo with GPS + orientation 6 comes out upright with no metadata`; M-48 (right way up on a real camera photo) | automated |
| Crop the photo | Crop a wide photo | M-41. `src/byod/crop.js` has pure helpers but no tests yet. | manual |
| Remove the background (optional) | Remove and keep | M-42 | manual |
| Remove the background (optional) | Removal unavailable | M-68 | manual |
| Remove the background (optional) | Not part of the first load | `npm run size` in CI (`scripts/check-size.mjs` excludes dynamic imports and `dist/vendor/`); M-66 | manual |
| Mark the nose | Mark and adjust | M-43 | manual |
| Mark the nose | Test boop before saving | M-44 (uses the same `isBoop`, which is unit tested) | manual |
| Name the dog | Name with markup characters | `qa-roster.test.js > bring-your-own-dog: name with markup characters > *` (8 tests); `roster.test.js > cleanName > keeps markup characters as literal text`; `ui-screens.test.js > player dogs > lists chips … keeping names as plain strings`; `security.test.js > no markup injection … > no innerHTML / outerHTML`; M-45, M-47 | automated |
| Saved on the device | Return visit | `store.test.js > dog store > a reopened store still has the dog (return visit)`; M-49, M-62 | automated |
| Saved on the device | Sixth dog | `store.test.js > dog store > keeps at most 5 dogs`; `ui-screens.test.js > player dogs > limits adding at the max`; `qa-roster.test.js > … saving tells the player … > the sixth-dog message asks the player to remove one first`; M-50 | automated |
| Remove your dog | Delete a dog | `store.test.js > dog store > saves, lists and deletes`; M-51, M-70 | automated |
| Play with your dog | Sprint round with your dog | `roster.test.js > loadRoster > merges built-in and device dogs into one shape`; M-47 | manual |

## web-deployment

| Requirement | Scenario | Verified by | Status |
|---|---|---|---|
| Plays in a phone browser | Phone portrait | M-01, M-05 (double tap and pinch don't zoom), M-15 | manual |
| Plays in a phone browser | Desktop | M-18, M-19 | manual |
| Loads quickly on a phone | First load size | `npm run size` (`scripts/check-size.mjs`, runs in `.github/workflows/deploy.yml`); M-20, M-65 | automated |
| Public static deploy | Push to main | `.github/workflows/deploy.yml`; M-23 | manual |
| Security baseline | CSP blocks outside scripts | `security.test.js > Content Security Policy (index.html meta tag) > *` (10 tests); M-21, M-22, M-71 | automated |
| Photo location data stripped | Check a committed photo | `no-exif.test.js > committed images carry no metadata > *`; `security.test.js > every image git would commit has no EXIF/GPS, XMP or IPTC metadata > *` | automated |

## Release gates (run before Dec 10)

```
npm test                 # everything must pass
QA_BETA=1 npm test       # beta gates: Snorri present, real cut-outs, picker/Remove target sizes, text sizes
npm run build && npm run size
```

The beta gates that fail today, and what fixes them:

| Gate | Fails because | Fix |
|---|---|---|
| `qa-roster > beta roster: Tek and Snorri are both present` | Snorri isn't in `dogs.json` | Task 8.1 |
| `qa-roster > beta roster: no placeholder photos remain` / `… cut-out …` | Tek's photos are opaque placeholders | Task 2.2 (Amanda's Photoshop cut-outs) |
| `qa-a11y > dog picker chips are at least 44 CSS px tall` | `UI_CHIP_H = 100` is about 42.7 CSS px on an iPhone SE in Safari | Raise to ≥ 104 (see accessibility.md A-01) |
| `qa-a11y > "Remove" button is at least 44 CSS px tall` | `UI_REMOVE_H = 96` (+ 6) is about 43.6 CSS px | Raise to ≥ 98 (≥ 104 recommended) |
| `qa-a11y > no UI text is smaller than 14 CSS px` | The footer (26), picker title (30) and bubble (30) come out at about 11–13 CSS px | See accessibility.md A-02 |
