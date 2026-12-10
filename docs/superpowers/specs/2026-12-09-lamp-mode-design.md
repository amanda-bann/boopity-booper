# Lamp mode: design

Status: **approved by Amanda, Dec 9, 2026** (reviewed by a builder-check agent first, its questions answered below). After the beta; not part of the testers' build.
Decisions below are Amanda's unless marked **Claude's call** (hers to overrule).

## What it is, and why

Lamp is a **desk-toy companion**: the player's dog floats as a blob of wax inside a lava lamp, glowing quietly on their phone or laptop while they study or work. They poke it now and then and it bloops. That's all. It's the cosy, ambient side of Boopity Booper, next to Sprint (a 30-second challenge) and Chill (a calm round that ends with "All done!").

Success: someone opens Lamp, picks their pet, and leaves it glowing beside them; it feels like *their* lamp with *their* dog in it, and poking it is a small, satisfying moment.

## Goals

- One dog-blob (the selected dog) plus a few plain wax blobs, moving like Amanda's real lamp: blobs leave the warm base one at a time, rise slowly, squash into ovals mid-way, pool under the cap, sometimes sink back; a soft dome swells and sinks at the base; tiny droplets now and then.
- The dog's **bubble wobbles; the face stays steady** (the photo is not distorted).
- **Poke the dog-blob:** a soft jiggle, then a slow drift away from the finger (as if pushed through thick liquid), then it carries on its way. Plays a **bloop** sound.
- Runs for as long as the player likes. No timer, score, boop count or end screen.
- Quiet. No music for now (music may be added later, and would follow the mute button).
- Light on the battery.

## Non-goals (for this version)

- No hearts, words, sparkles or sneeze (none of the Sprint / Chill boop effects).
- No stretchy / morphing dog photo (an idea for later).
- No music yet.
- No keeping the screen awake: the phone's own auto-lock decides (Amanda: people can change that themselves; we don't assume).
- Not in the beta build.

## Anti-goals (would make it a failure even if it works)

- Busy, flashy or game-like: it must stay calm.
- Draining a phone battery noticeably faster than an ordinary open web page.
- The dog's face warped or hard to see.
- Looking like generic bubbles rather than lava.

## How it fits the game

- **Mode switch:** `Sprint | Chill | Lamp` on the start screen (today `buildModeSwitch` in `src/scenes/Start.js` shows two; `UI_MODE_LABELS` in `src/config.js`; the last mode is remembered in `STORAGE_MODE` and resolved by `resolveMode` in `src/logic/chill.js`, which must learn `'lamp'`). The label is **"Lamp"** (Amanda; "Lava Lamp" is too wide for small phones, where the switch already gets squeezed).
- **Which dog:** the picker as it is (Tek, Snorri, Random, the player's pets). Tapping the start screen's pop-up dog starts the mode, as for Sprint and Chill. **Random in Lamp: Claude's call** — one random dog for the visit (a desk companion shouldn't change identity), picked when the Lamp screen opens. The dog can only be changed on the start screen, so Lamp never needs to restart itself; going Home and opening Lamp again picks again.
- **Pause:** a pause button like Sprint's (`openPause` / `closePause` in `src/scenes/Sprint.js`): **Keep playing / Home**, Home goes straight to the start screen. No results screen.
- **Mute:** the existing Hud mute button, unchanged.
- **Page hidden** (tab switched, phone locked): pause the animation, as Sprint and Chill do (`game.events` 'hidden' / 'visible').

## Look

- **Background: Amanda's pink moon sky photo** (`public/assets/ui/bg-moon.jpg`, already in the game and currently unused), dimmed to dusk so the lamp's glow stands out. Added to `SCREEN_BGS` as `lamp: 'moon'`. Amanda also wants to **see option A**, her real room from the lamp photo (blurred and dimmed), side by side before deciding: build a dev switch for it (e.g. `?lampbg=room`).
- **The lamp: Amanda's photo of her real lamp**, which she cuts out in Photoshop as a transparent PNG, the whole lamp cap to base, with the **inside of the glass transparent** (wax and pink liquid removed). At least 1400 px tall. Optional second PNG, same size: just the glass reflections (white streaks), drawn **over** the wax so it reads as behind glass. She'll name the files; Claude processes them into `public/assets/` like the dog cut-outs and backgrounds.
- **Layout:** the game is one fixed 720×1280 layout scaled to fit (`Phaser.Scale.FIT`), so there are no new aspect-ratio cases; the black frame fills any spare space on a laptop. **The lamp fills the screen top to bottom** with margins, kept clear of the pause button (top left) and mute button (top right) (the phone is lamp-shaped); centred; the moon sky around it. On a laptop the game's black frame surrounds it as usual.
- **Liquid and wax colours: match Amanda's real lamp, with a hint of purple** (from her photos and videos):
  - liquid: see-through hot pink (roughly #FF2E7E at 40-60% over the glass), with a faint purple tint toward the glass edges (roughly #9B4DCA at low strength);
  - wax: coral-red near the top (roughly #F2402E), warming through orange (#FF8A3D) to warm yellow (#FFD36B) near the base;
  - a warm glow from the base up through the bottom of the liquid.
  These hex values are starting points read from her photos; the builder tunes them against her cut-out, and Amanda approves the result.
- **The dog floats *among* the wax; it does not merge with it (Amanda, Dec 9: "floats among for now, melts in later").** The dog-blob is a separate sprite, not part of the wax field: wax blobs drift around, behind and past it, but never join onto its rim. Merging wax into the dog's rim is a later upgrade (see Later).
- **The dog-blob:** the dog's photo in a round bubble (as player pets already are: `bubbleCanvas` in `src/byod/runtime.js`), with a wax-coloured, wobbling rim so it belongs among the wax. The face stays steady inside. **Size: Claude's call** — as big as the glass comfortably allows with room to drift; if Amanda finds it too small once she sees it, a tighter crop of the lamp is the fallback.
- **The bloop:** Amanda's own recording. **Lamp ships and merges without it** (Claude's call): a missing bloop file is skipped quietly (no load error), and `npm run sounds` / `npm run size` pass with no `bloop` folder. Amanda's own recording (her rule: only her own recordings). She records it into `raw-sounds/bloop/`; `npm run sounds` processes it (add `bloop` to `TARGETS` and to the sounds the game ships). Until it exists, Lamp is silent on a poke (no placeholder sound).

## Approaches considered

1. **Live wax drawn by the game (chosen).** The game draws the liquid and wax inside the lamp's glass window. Wax blobs merge and split like real wax ("metaballs": soft fields added together and cut at a threshold, so blobs melt into each other), as a WebGL shader in Phaser. The dog-blob floats among them as its own sprite. Light to download, tunable, and the dog lives among the wax. Most code; needs tuning to look soft.
2. A looping video of her real lamp inside the glass. Real wax, but several MB (the first-load budget is 3 MB), a visible loop point, and the dog can't touch the wax. Rejected.
3. Simple soft circles, no merging. Quickest, but reads as bubbles, not lava. Rejected as the main look; **kept as the fallback** (below).

## Technical constraints

- Phaser 3.90, `Phaser.AUTO` (WebGL where available, Canvas otherwise), 720×1280 game size scaled to fit.
- **Fallback (ships with Lamp, Claude's call):** where WebGL isn't available or the shader fails to compile, draw the wax as soft, blurred circles (approach 3) with the same motion. Lamp must never be blank or broken. To make that cheap, **the blob simulation (positions, sizes, rise / pool / sink life) lives in plain JavaScript**, shared by the shader renderer, the fallback and the tests; the shader only renders it. Low frame rate on slow devices does not switch to the fallback automatically.
- **Battery (Claude's calls):** only the **wax field** redraws at a reduced rate (about 30 fps, lower if it still looks smooth; rendering it at half resolution is fine since it's soft anyway). Do **not** use Phaser's global `fps.limit`: the dog, the poke jiggle and drift, the pause menu and the mute button stay at the game's normal rate. Stop the wax redraw entirely while paused or hidden. **Pass bar:** Amanda leaves Lamp open on her iPhone (Safari, screen on) for an hour and judges the drain against her phone sitting on an ordinary web page; it's an item on her test checklist, not an automated test.
- **Download size:** Lamp's art (cut-out, reflections, bloop) loads **when Lamp is first opened**, not in the first load, like Chill's music today (`startMusic` in `src/scenes/Chill.js`). Keep it small (target well under 1 MB). `npm run size` must stay under the 3 MB first-load budget.
- **Reduced motion** (`prefersReducedMotion()` in `src/ui.js`): slower, gentler movement and no jiggle overshoot; the lamp still glows and the dog still bloops.
- **Poke detection:** a tap anywhere on the dog-blob's bubble counts (generous, as a desk toy isn't a skill test); taps elsewhere do nothing (no miss effect). The Hud mute button keeps its own taps (`isOver`).
- **Lazy-loaded audio gotcha:** don't gate playing on `this.sys.isActive()` during `create()` (the Chill music bug fixed Dec 9, `tests/chill-music.test.js`).

## The lamp art (arrived Dec 9)

Amanda's files, in `raw-photos/background/lava-lamp/` (hers; Claude only reads them and writes processed copies under `public/assets/`):
- `lava-lamp.png`: the cut-out, 3213 × 5712, cap (top) and base (bottom) only, with the glass removed. The metal is silver; it looks bronze because of evening light (keep as is).
- `lava-lamp-glass.png`: the **glass shape** (a solid grey silhouette), same size and alignment. This is the window the liquid and wax are drawn in. Checked: it meets the cap and base cleanly with no holes; a hairline of up to 4 px at the cap join is covered by growing the shape a few pixels under the metal.
No stand-in lamp is needed. Processing scales both down to the game's size (the lamp is drawn about 1100-1200 game px tall), keeping them aligned.

## What's left to the builder

- The metaball shader and its parameters (number of plain blobs, sizes, speeds, how the base dome and droplets behave), tuned to look like Amanda's videos (12 frames from each are in the brainstorm notes; the originals are in `raw-photos/background/lava-lamp/`).
- How the dog-blob moves among the wax (it should follow the same rise / pool / sink life as the wax, maybe a little slower so it's easy to watch).
- Where the pause button sits on this screen.
- Tests in the style of `tests/sprint-scene.test.js` for the scene logic (mode switch, poke, pause, hidden, lazy loading).

## Later

- Wax that **melts into** the dog's bubble (a soft neck joining them, as if the dog is made of wax).
- A stretchy / morphing dog.
- Music (maybe a slowed-down chiptune), following the mute button.

## Open items (Amanda)

- ~~The lamp cut-out~~ and ~~glass shape~~: done Dec 9.
- The glass reflections: Claude generates soft white streaks from the glass shape (Amanda, Dec 9: "just with white"); a painted `lava-lamp-reflections.png` from her, if she makes one, replaces them.
- The bloop recording: Amanda will record it.
- After seeing it: moon (C) vs her room (A); dog-blob size; colours.
