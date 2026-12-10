// Every tunable lives here so playtesting can change feel without touching game code.

// Design canvas: 720 x 1280 portrait, scaled with FIT.
export const GAME_WIDTH = 720;
export const GAME_HEIGHT = 1280;

// Sprint round
export const ROUND_SECONDS = 30;
// Speeds are in screen widths per second (multiplied by GAME_WIDTH at runtime).
export const START_SPEED = 0.25;
export const END_SPEED = 0.7; // was 0.9: too frantic at the end in Amanda's playtest (Dec 2)
// Sprint shows a new photo every few boops, on Random a random pet (Amanda, Dec 9: every boop
// was too busy; before that, a 35% chance of another photo of the same dog). Chill doesn't swap on boops.
// Dev ?swapevery=1..5 compares.
const SWAP_PARAM = import.meta.env?.DEV && typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('swapevery')) : 0;
export const SPRINT_SWAP_EVERY = SWAP_PARAM >= 1 && SWAP_PARAM <= 5 ? Math.round(SWAP_PARAM) : 3;
export const DIRECTION_NUDGE_DEG = 25;
export const MAX_FRAME_DELTA_MS = 250;

// Layout (game px)
export const HUD_HEIGHT = 140;
export const PLAY_INSET = 16;
// The dog photo is fitted inside this box (game px).
export const DOG_MAX_W = 380;
export const DOG_MAX_H = 440;
export const PHOTO_SWAP_DELAY_MS = 140;

// Hitbox
export const MIN_HITBOX_PX = 44; // CSS px, diameter
// Mouse/trackpad clicks chase a moving nose with a cursor, which is far harder than a finger tap,
// so they get a bigger target. Touch and pen are unchanged.
// Dec 4: 2x / 88 px first (Amanda's pick), but on the laptop booping became far too easy,
// so it came halfway back: 1.5x / 66 px. Awaiting her laptop playtest.
export const MOUSE_HITBOX_SCALE = 1.5; // times the drawn nose radius
export const MIN_HITBOX_MOUSE_PX = 66; // CSS px, diameter

// Boop effects
export const SQUASH = 0.15;
export const SQUASH_IN_MS = 60;
export const SPRING_BACK_MS = 320;
export const TILT_DEG = 8;
export const HIT_STOP_MS = 60;
export const HAPTIC_MS = 15;
export const BURST_BASE = 6;
export const BURST_PER_STREAK = 1; // +1 per streak step: 6..10
export const BURST_REDUCED_MOTION = 3;
export const STREAK_CAP = 5;
export const PITCH_VARIATION = 0.08; // +/- 8%
export const STREAK_PITCH_CENTS = 100;
// The dog sneezes after a random 9-13 boops, then again after another 9-13 (about every 11).
// History: 1 in 25 per boop (a whole round could pass without one), then 1 in 10 per boop
// (streaky: early and back-to-back sneezes felt like far too many). Spacing chosen Dec 4.
export const SNEEZE_EVERY_MIN = 9;
export const SNEEZE_EVERY_MAX = 13;
export const WORD_POP_MS = 380;

// Screens
export const RESULTS_TAP_GUARD_MS = 500;
export const TEK_POPUP_MS = 1600;

// Bring your own dog
export const MAX_PLAYER_DOGS = 3; // Amanda, Dec 6: 3 for now (the start screen's tags got crowded)
export const PHOTO_MAX_PX = 720;
export const PHOTO_QUALITY = 0.8;
export const NAME_MAX_CHARS = 20;
export const DEFAULT_DOG_NAME = 'Your pet';

// Audio
export const MUSIC_MAX_RATE = 1.5;
// Sprint music: chiptune "In the Hall of the Mountain King" (npm run music). A draft Claude
// arranged in code on Dec 4 for Amanda to judge; set to null to play without music.
export const MUSIC_SRC = 'assets/audio/mountain-king.m4a';
// Music sits under the boops and sneeze (Amanda's own sounds stay in front).
export const MUSIC_VOLUME = 0.32; // was 0.45; "a little quieter" (Amanda, Dec 4)

// Storage keys
export const STORAGE_MUTED = 'boopity.muted';
export const STORAGE_DOG = 'boopity.dog';

// UI engineer: screen layout (game px). Placeholders until Amanda picks the final layout.
export const UI_SIDE_MARGIN = 16;
// Hud mute button (top-right).
export const UI_MUTE_SIZE = 104;
export const UI_MUTE_MARGIN = 16;
// Start screen: logo sits below the mute button row, fitted to the width.
export const UI_LOGO_TOP = 40; // was 128; the logo sits beside the mute button, not under it (Dec 6: more room for Tek)
export const UI_LOGO_MAX_H = 230; // was 260
export const UI_LOGO_MIN_H = 80; // the logo shrinks (down to this) when the picker needs room
// When the logo is narrow enough it moves up beside the mute button (compact layout).
export const UI_LOGO_COMPACT_TOP = 16;
export const UI_LOGO_COMPACT_MAX_W = 448;
export const UI_MIN_TAP_CSS = 46; // every hit area is at least this many CSS px (44 + margin)
export const UI_CHECK_R = 18; // selected-chip check badge radius
export const UI_ERROR_TOAST_MS = 5000;
// Confirmations ("Rex is saved on this device", "Rex was removed") clear sooner than errors:
// 5 s felt like it lingered (Amanda's iPhone test, Dec 4). A tap still clears either at once.
export const UI_INFO_TOAST_MS = 2500;
// Tek pop-up box (the photo is fitted inside) and her speech bubble.
export const UI_TEK_MAX_W = 300;
export const UI_TEK_MAX_H = 260;
export const UI_TEK_MIN_H = 140;
// Tek's speech bubble on the start screen: a new line each time she pops up, starting with
// how to play (Amanda, Dec 4: nothing told new players to tap Tek). Add lines freely; keep
// each short enough for one line.
export const UI_BUBBLE_LINES = ['Boop my nose to play!', 'Wanna play? Let’s go!'];
export const UI_BUBBLE_FONT = 34; // floor: 34 (>= 14 CSS px on an iPhone SE)
export const UI_BUBBLE_PAD = 18;
export const UI_BUBBLE_TAIL = 18;
export const UI_TEK_POP_IN_MS = 320;
export const UI_TEK_POP_OUT_MS = 180;
export const UI_TEK_OVERSHOOT = 0.12; // Back.Out peaks about 10% past full size
export const UI_TEK_MIN_MOVE = 140; // a new spot is at least this far from the last one
export const UI_AREA_GAP = 16; // space between the Tek area and the logo / picker
// Dog picker.
export const UI_CHIP_H = 108; // grows at runtime to UI_MIN_TAP_CSS if the canvas is scaled smaller
export const UI_CHIP_PAD_X = 28;
export const UI_CHIP_GAP = 16;
export const UI_CHIP_FONT = 34; // floor: 34; long names are truncated, never scaled down
// The drawn tag can be smaller than its tap area: the tap area never goes under UI_MIN_TAP_CSS,
// it just reaches into the gap around the tag. Amanda (Dec 6): "these tags are too big".
// Dev only, to compare: ?tags=now | a | b (see tagLook()). The default is TAG_LOOK.
export const TAG_LOOKS = {
  now: { h: 108, pad: 28, font: 34 },
  a: { h: 84, pad: 20, font: 32 }, // snug: tag = the minimum tap size on most phones
  b: { h: 70, pad: 26, font: 30 }, // small: tag smaller than the tap area around it
};
export const TAG_LOOK = 'b'; // Amanda picked B (small), Dec 6
export function tagLook() {
  const dev = import.meta.env?.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).get('tags');
  return TAG_LOOKS[dev] ?? TAG_LOOKS[TAG_LOOK];
}
export const UI_PICKER_TITLE = 'Who do you want to boop?';
export const UI_PICKER_TITLE_FONT = 36; // floor: 36
export const UI_REMOVE_W = 460;
export const UI_REMOVE_H = 108;
export const UI_REMOVE_FONT = 34;
export const UI_FOOTER_TEXT = 'Your pets are saved on this device only.';
export const UI_FOOTER_FONT = 34; // floor: 34
export const UI_BOTTOM_MARGIN = 24;
// Version and release date, small, bottom right of the start screen, in the sign-off's deep indigo
// (Amanda, Dec 9). The version is package.json's (semantic versioning: 0.x = beta; 0.1.0 = the
// first beta, 0.1.1 a fix, 0.2.0 the next round of features, 1.0.0 = done). Bump the version
// in package.json and this date together.
export const UI_RELEASE_DATE = '12/10/2026';
export const UI_VERSION_FONT = 22;
// Results screen.
export const UI_SCORE_FONT = 128;
export const UI_RESULTS_BUTTON_W = 440;
export const UI_RESULTS_BUTTON_H = 110;

// gameplay engineer
export const SNEEZE_SHAKE_DEG = 16; // peak angle of the sneeze wiggle
export const SNEEZE_SHAKE_CYCLES = 5; // wiggles in one sneeze
export const SNEEZE_SHAKE_MS = 600;
// The sneeze is the one effect allowed past the 400 ms budget: it is rare and meant to stand out.
export const SNEEZE_PAUSE_MS = 700; // the dog stops moving this long (the round timer keeps running)
export const SNEEZE_WORD_SIZE = 150; // big "achoo!" in the middle of the play area
export const SNEEZE_WORD_Y = 0.4; // fraction of the game height
export const SNEEZE_WORD_MS = 1000; // pop in, shake, hold, fade
export const SNEEZE_WORD_SHAKE_DEG = 7;
export const SNEEZE_BURST_MULT = 2.5; // extra particles on a sneeze
export const SPRING_EASE_PARAMS = [1, 0.3]; // Elastic.Out amplitude, period
export const PARTICLE_LIFESPAN_MS = 380; // max; every effect ends within 400 ms
export const PARTICLE_SPEED_MIN = 160;
export const PARTICLE_SPEED_MAX = 420;
export const WORD_POOL_SIZE = 6;
export const WORD_RISE_PX = 80;
export const WORD_SIZE = 60;
export const MISS_RING_MS = 220;
export const MISS_RING_RADIUS = 36;
export const MIN_AXIS_ANGLE_DEG = 18; // keeps the dog from bouncing flat along one axis
export const HUD_MUTE_RESERVE = 130; // game px kept free top-right for the Hud mute button
export const HUD_TEXT_SIZE = 50;
export const MAX_MOVE_DELTA_MS = 50; // movement only; the round timer uses the real delta (capped by MAX_FRAME_DELTA_MS)
export const MISS_PUFF_COUNT = 5;

// Photo / BYOD engineer: crop frame, nose marker and background removal
export const CROP_START_COVER = 0.9; // the crop frame starts at 90% of each side of the photo
export const CROP_MIN_PX = 64; // smallest crop, in photo px (less if the photo itself is smaller)
export const NOSE_DEFAULT_R = 0.08; // fraction of the photo width
export const NOSE_R_MIN = 0.02;
export const NOSE_R_MAX = 0.3;
export const BG_REMOVE_TIMEOUT_MS = 60000; // give up waiting (slow network for the ~17 MB of files)
export const BG_MIN_COVERAGE = 0.03; // below this share of dog pixels we say no dog was found
// Worst case (no gzip) download for background removal: WASM 14.7 MB + loader 0.3 MB +
// DeepLab v3 model 2.8 MB. Shown on the button so players on phone data know first.
export const BG_DOWNLOAD_MB = 18;
// Beta: crop-only bring-your-own-dog (Amanda, Dec 4). The "Remove background" button is hidden,
// so the 18 MB never downloads. The code and vendor files stay, ready to switch back on.
export const BG_REMOVE_ENABLED = false;
export const MAX_PHOTOS_PER_DOG = 1; // beta: one photo per player dog
export const PHOTO_MAX_FILE_BYTES = 40 * 1024 * 1024; // bigger picks get the friendly error before decoding

// ---------------------------------------------------------------------------
// Chill mode (Amanda, Dec 6): no timer; the dog floats, waves, rises like a balloon, peeks up or
// peeks in from a side; with Random picked, each pass can be a different dog; a miss gets a "nope" wiggle; Done goes to Results.
// CHILL_ENABLED = false hides the Sprint | Chill switch, and the game is Sprint-only again.
export const CHILL_ENABLED = true;
export const STORAGE_MODE = 'boopity.mode';
// Lamp (the desk toy) comes after the beta: off by default. Dev only: ?lamp=1 turns it on.
export const LAMP_ENABLED = !!(import.meta.env?.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).get('lamp') === '1');
// Each pass gets its own gentle speed (screen widths per second; Sprint starts at 0.25), and now and
// then a "zoomie" (Amanda, Dec 6: "a little faster here and there, nothing frantic").
export const CHILL_SPEED_MIN = 0.17;
export const CHILL_SPEED_MAX = 0.24;
export const CHILL_ZOOM_CHANCE = 0.2;
export const CHILL_ZOOM_SPEED = 0.32;
// How often each way of showing up is picked (never the same twice in a row).
export const CHILL_MOVE_WEIGHTS = { float: 3, wave: 2, balloon: 2, peek: 1.5, edge: 1.5 };
export const CHILL_DRIFT_DEG = 12; // a float-by heads up to this many degrees off level
export const CHILL_BOB_PX = 22; // float: gentle up-and-down
export const CHILL_BOB_HZ = 0.3;
export const CHILL_WAVE_PX = 70; // wave: a bigger, slower swell
export const CHILL_WAVE_HZ = 0.22;
export const CHILL_BALLOON_DRIFT_DEG = 15;
export const CHILL_PEEK_IN_MS = 650;
export const CHILL_PEEK_HOLD_MS = 3000; // fixed: boops don't keep it there (it used to get stuck)
export const CHILL_PEEK_OUT_MS = 500;
export const CHILL_PEEK_RISE_PX = 90; // rises this far into place as it fades in
export const CHILL_EDGE_SHOW = 0.6; // a side peek shows this much of the dog's width
export const CHILL_EDGE_IN_MS = 700;
export const CHILL_NOPE_DEG = 9; // the miss wiggle
export const CHILL_NOPE_MS = 480;
// Loaded when Chill starts (not on first load). Drafts made in code by Claude, Dec 6:
// Satie's Gymnopédie No. 1 as 80s dream pop (npm run music:dream; Amanda: Parting Glass felt
// too sad and sleepy), and The Parting Glass (npm run music:chill). Dev only: ?chillmusic=pg.
const DEV_PG = import.meta.env?.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).get('chillmusic') === 'pg';
export const CHILL_MUSIC_SRC = DEV_PG ? 'assets/audio/parting-glass.m4a' : 'assets/audio/gymnopedie.m4a';
export const CHILL_MUSIC_VOLUME = 0.4;
// One painting per screen (Amanda, Dec 7: "every mode has a different background").
// Each is one of her photos: raw-photos/background/BB-bkgrnd-<name>.png becomes
// public/assets/ui/bg-<name>.jpg (`npm run backgrounds`), one to one. raw-photos/background/old-v/
// is retired and never used. Dev: ?<screen>bg=<name> tries a painting on one screen.
export const SCREEN_BGS = {
  loading: 'wash', // flows into the start screen (Dec 9 evening: the painting, like start)
  start: 'wash', // Amanda's original painting, sunset into meadow (Dec 9 evening: back from the moon, "more dynamic"). Source: raw-photos/background/old-v/BB-bkgrnd-wash-1.png, bottom crop
  sprint: 'rainbow', // lavender and peach sky, rainbow top to bottom (Dec 9)
  results: 'rainbow', // Time's up! / All done!
  chill: 'chill', // lavender and pink clouds (Dec 7)
  pet: 'pet', // adding your own pet: blue and gold sky with trees (Dec 8-9)
  // Only with Lamp on, so Boot doesn't download it for a game without Lamp.
  ...(LAMP_ENABLED ? { lamp: 'moon' } : {}), // Amanda's pink moon sky, dimmed to dusk (LAMP_BG_DIM). Dev: ?lampbg=lamp-room tries her room
};
export const UI_CHILL_RESULTS_TITLE = 'All done!'; // Sprint's is "Time's up!" (placeholder wording)
export const UI_MODE_LABELS = { sprint: 'Sprint', chill: 'Chill', lamp: 'Lamp' };

// ---------------------------------------------------------------------------
// Lamp mode (Dec 9): the dog floats as a bubble among the wax in Amanda's lava lamp.
// Distances are lamp-image px (public/assets/lamp/glass.json); reduced motion halves the speeds.
export const LAMP_WAX_COUNT = 6; // plain wax blobs (the dog-blob is extra)
export const LAMP_RISE_PX_S = 14; // how fast a wax blob rises, about
export const LAMP_DOG_SPEED_SCALE = 0.7; // the dog rises, pools and sinks at this share of the wax's speed
export const LAMP_POKE_PUSH = 60; // a poke pushes the dog away from the finger at this many px/s ...
export const LAMP_POKE_DECAY_MS = 900; // ... halving every this many ms (thick liquid)
export const LAMP_WOBBLE = 0.03; // idle wobble of the dog's rim (+/- scale)
export const LAMP_JIGGLE = 0.12; // the poke jiggle's peak (+/- scale), none with reduced motion
export const LAMP_JIGGLE_MS = 600; // the poke jiggle is over in this long
export const LAMP_WAX_FPS = 30; // the wax field redraws at this rate (battery); the dog stays at full rate
export const LAMP_DOG_D = 170; // the dog bubble's diameter, game px (smaller if the glass is narrower: Lamp.js)
// The dog's picture in its bubble (Amanda, Dec 9: Snorri's ears were cut off by a square around the
// nose). 'square': the whole picture fits the bubble's square edge to edge (only its very corners can
// fall outside the circle); 'circle': the whole picture inside the circle (smaller).
const LAMP_PARAMS = import.meta.env?.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
/**
 * A dev switch's value from `table`, only if the switch is really in the address (Amanda, Dec 9:
 * with no ?lamptint, Number(null) = 0 picked "no pink"); otherwise `fallback`.
 */
export function devPick(params, key, table, fallback) {
  if (!params?.has(key)) return fallback;
  const v = params.get(key);
  return v !== '' && Object.hasOwn(table, v) ? table[v] : fallback;
}
// 'shape' (Amanda's pick, Dec 9): the dog's own outline fits the circle; the photo's transparent parts may
// fall outside it, so dogs come out bigger with nothing cut off. ?lampfit=square|circle compares.
// With 'shape': how much of the dog must be inside the circle. The cut-outs are trimmed tight (paws,
// ears and tails reach the corners), so 1 (all of it) keeps full-body dogs small; less lets the tips
// fall outside for a bigger dog. Dev ?lampcover=100|97|92 compares.
const COVER = { 100: 1, 97: 0.97, 92: 0.92 };
export const LAMP_BUBBLE_COVER = devPick(LAMP_PARAMS, 'lampcover', COVER, 0.92); // Amanda's pick (Dec 9): 92, "for enjoyment of their sweet faces"
export const LAMP_BUBBLE_FIT = ['square', 'circle'].includes(LAMP_PARAMS?.get('lampfit')) ? LAMP_PARAMS.get('lampfit') : 'shape';
// A pinkish cast over the dog, as if it's in the lamp (Amanda, Dec 9): the lamp's pink at this alpha.
// Dev ?lamptint=0..3 compares (0 none, 1 light, 2 medium, 3 strong = default).
const LAMP_TINTS = [0, 0.12, 0.2, 0.3];
export const LAMP_DOG_TINT = devPick(LAMP_PARAMS, 'lamptint', LAMP_TINTS, LAMP_TINTS[3]); // Amanda's pick (Dec 9): strong
export const LAMP_LIQUID_PINK = 0xff2e7e; // the liquid's pink (spec), used for the dog's cast
// The bulb's light (Amanda, Dec 9): the liquid glows at the bottom and fades darker toward the cap,
// and a soft glow hugs the outside of the glass. 0 = flat (as first built), 1 soft,
// 2 medium, 3 strong (default). Dev ?lampglow=0..3 compares.
const GLOW_PARAM = Number(LAMP_PARAMS?.get('lampglow'));
export const LAMP_GLOW_LEVEL = [0, 1, 2, 3].includes(GLOW_PARAM) && LAMP_PARAMS?.has('lampglow') ? GLOW_PARAM : 3; // Amanda's pick (Dec 9): strong
// The glow hugging the glass, per level (Amanda, Dec 9: light through the glass, not a blob on the base).
export const LAMP_GLOW_ALPHA = [0, 0.35, 0.55, 0.75];
// The moon beside the lamp (Amanda, Dec 9: the lamp hid it). The moon photo is zoomed so its moon
// (photo point `focus`, in its 720x1280) sits at screen point `to`, up and left of the glass.
// Dev ?lampmoon=0 shows the photo as before.
export const LAMP_MOON_FRAME = LAMP_PARAMS?.get('lampmoon') === '0' ? null : { zoom: 1.4, focus: { x: 258, y: 540 }, to: { x: 115, y: 330 } };
export const LAMP_TOP = 70; // the lamp's top edge, game px (clear of the pause and mute buttons)
export const LAMP_BG_DIM = 0.35; // a deep indigo over the background, so the lamp's glow stands out
// The lamp opens mid-flow (the wax fast-forwarded about a minute), not cold like a real lamp that
// takes a minute or two to get going. Dev only: ?lampwarm=0 tries the cold start.
export const LAMP_WARM_START = !(import.meta.env?.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).get('lampwarm') === '0');
// Loaded the first time Lamp opens, never at startup (npm run lamp makes the art). Reflections and
// the bloop are optional: if either is missing, Lamp goes on without it.
export const LAMP_ART = {
  metal: 'assets/lamp/lamp.webp',
  glass: 'assets/lamp/glass.png',
  data: 'assets/lamp/glass.json',
  reflections: 'assets/lamp/reflections.webp',
  bloop: 'assets/audio/bloop.wav',
};
