// Lamp mode simulation: where every wax blob and the dog-blob are. No Phaser, so it can be unit
// tested, and the shader renderer, the soft-circles fallback and the tests all share it.
// All distances are lamp-image px (the glass profile from public/assets/lamp/glass.json).
//
// Motion model: each blob (and the dog) is a slow state machine, like a real lava lamp:
//   rest (warm in the base) -> rise (eases in, slows as it nears the cap) -> pool (under the cap)
//   -> sink (back down) -> rest ...
// The vertical speed comes from the phase; the sideways sway is a slow sine added as a velocity,
// so a push (a poke, or the glass wall) moves the blob for good instead of springing back.
// After every step each blob is confined to the glass: its whole circle, not just its centre,
// so it can't poke into the narrow joins under the cap and above the base.

import {
  MAX_FRAME_DELTA_MS,
  LAMP_WAX_COUNT,
  LAMP_RISE_PX_S,
  LAMP_DOG_SPEED_SCALE,
  LAMP_POKE_PUSH,
  LAMP_POKE_DECAY_MS,
  LAMP_WOBBLE,
  LAMP_JIGGLE,
  LAMP_JIGGLE_MS,
} from '../config.js';

// Tuning that only this file needs.
const REDUCED_SPEED = 0.5; // reduced motion halves the speeds
const WAX_R = [0.1, 0.17]; // wax blob radius, as a share of the glass's typical width
const SPEED_SPREAD = [0.85, 1.15]; // each blob rises a little faster or slower than the next
const SINK_SCALE = 0.8; // sinking is a touch slower than rising
const EASE_IN_MS = 2500; // leaving the base or the cap, the speed builds up over this long
const REST_MS = [5000, 14000]; // time warming in the base
const POOL_MS = [6000, 16000]; // time pooled under the cap
const FIRST_LEAVE_MS = 1500; // the first blob leaves the base this soon
const STAGGER_MS = 6000; // then the others, about this far apart
const LEAVE_GAP_MS = 4000; // never two blobs leaving the base closer together than this
const SWAY = 0.04; // sideways sway, as a share of the glass's typical width
const SWAY_PERIOD_MS = [14000, 24000];
const SWAY_BY_PHASE = { rest: 0.25, rise: 1, pool: 0.6, sink: 0.6 };
const SQ_MIN = 0.6; // most squashed (height / width) mid-rise
const SQ_EASE_MS = 700; // squash eases in and out over about this long
const SWELL_MS = 40000; // the base dome swells and sinks once in this long
const BASE_H = [0.06, 0.12]; // base dome height (sunk..swollen), as a share of the glass height
const DROP_EVERY_MS = [20000, 40000]; // a tiny droplet leaves the base about this often
const DROP_R = [3, 6]; // droplet radius
const DROP_SPEED = 0.6; // droplets rise at this share of the wax's speed
const IDLE_WOBBLE_MS = [2700, 3300]; // the dog rim's idle wobble periods (x, y)
const JIGGLE_PERIOD_MS = 220;
// A warm start fast-forwards the wax this long (twice that with reduced motion: same point in the
// flow), so it opens mid-flow. 70 s, not 90: in Amanda's lamp the first wave has all sunk by 90 s.
const WARM_START_MS = 70000;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const between = (rng, [lo, hi]) => lo + rng() * (hi - lo);
const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * The glass's inside edges at height y: linear between rows; between top and the first row, and
 * between the last row and bottom, the nearest row's edges. null outside top..bottom.
 */
export function glassAt(profile, y) {
  const { top, bottom, rows } = profile;
  if (!(y >= top && y <= bottom) || rows.length === 0) return null;
  const first = rows[0];
  const last = rows[rows.length - 1];
  if (y <= first[0]) return { left: first[1], right: first[2] };
  if (y >= last[0]) return { left: last[1], right: last[2] };
  let lo = 0;
  let hi = rows.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (rows[mid][0] <= y) lo = mid;
    else hi = mid;
  }
  const [y0, l0, r0] = rows[lo];
  const [y1, l1, r1] = rows[hi];
  const f = (y - y0) / (y1 - y0);
  return { left: l0 + (l1 - l0) * f, right: r0 + (r1 - r0) * f };
}

/** Where a circle of radius r centred at height y can sit: { lo, hi } for its centre x, or null. */
function xRange(profile, y, r) {
  if (y - r < profile.top || y + r > profile.bottom) return null;
  let lo = -Infinity;
  let hi = Infinity;
  const n = Math.max(2, Math.ceil(r / 2)); // samples every ~2 px down the circle, centre included
  for (let k = -n; k <= n; k++) {
    const dy = (r * k) / n;
    const g = glassAt(profile, clamp(y + dy, profile.top, profile.bottom));
    const chord = Math.sqrt(Math.max(0, r * r - dy * dy));
    lo = Math.max(lo, g.left + chord);
    hi = Math.min(hi, g.right - chord);
  }
  return lo <= hi ? { lo, hi } : null;
}

/** The highest and lowest centre heights where a circle of radius r fits, or null. */
function span(profile, r) {
  let ceil = null;
  for (let y = Math.ceil(profile.top + r); y <= profile.bottom - r; y++) {
    if (xRange(profile, y, r)) {
      ceil = y;
      break;
    }
  }
  if (ceil === null) return null;
  let floor = ceil;
  for (let y = Math.floor(profile.bottom - r); y > ceil; y--) {
    if (xRange(profile, y, r)) {
      floor = y;
      break;
    }
  }
  return { ceil, floor };
}

/** The glass's typical inside width (the median row width). */
function bodyWidth(profile) {
  const widths = profile.rows.map(([, l, r]) => r - l).sort((a, b) => a - b);
  return widths[widths.length >> 1];
}

/** A blob that follows the rest / rise / pool / sink life (shared by the wax and the dog). */
function makeMover({ profile, r, rng }) {
  let s = span(profile, r);
  while (!s && r > 1) {
    r *= 0.95; // too big for this glass: shrink until it fits, rather than break
    s = span(profile, r);
  }
  const w = bodyWidth(profile);
  return {
    x: 0,
    y: s.floor,
    r,
    phase: 'rest',
    t: 0,
    dur: 0,
    ceil: s.ceil,
    floor: s.floor,
    speedK: between(rng, SPEED_SPREAD),
    swayA: w * SWAY,
    swayW: (2 * Math.PI) / between(rng, SWAY_PERIOD_MS), // rad per ms
    swayPh: rng() * 2 * Math.PI,
  };
}

/** Keep the whole circle inside the glass. Returns { movedX, movedY }: which way it had to move. */
function confine(profile, m) {
  const x0 = m.x;
  const y0 = m.y;
  m.y = clamp(m.y, m.ceil, m.floor);
  let range = xRange(profile, m.y, m.r);
  // In an odd-shaped glass a height between ceil and floor might not fit: head for the middle.
  const mid = (m.ceil + m.floor) / 2;
  for (let i = 0; !range && i < 4000; i++) {
    m.y += clamp(mid - m.y, -1, 1);
    range = xRange(profile, m.y, m.r);
  }
  if (!range) {
    m.y = m.ceil;
    range = xRange(profile, m.y, m.r);
  }
  m.x = clamp(m.x, range.lo, range.hi);
  return { movedX: m.x !== x0, movedY: m.y !== y0 };
}

/**
 * One step of the life: dt in ms, clockMs = the owner's clock (for the sway), speed = rise px/s,
 * k = the reduced-motion factor.
 */
function live(m, dt, { clockMs, speed, k }) {
  const sec = dt / 1000;
  const ramp = Math.min(1, m.t / EASE_IN_MS);
  m.t += dt;
  if (m.phase === 'rise') {
    const near = clamp((m.y - m.ceil) / (2 * m.r), 0.3, 1);
    m.y -= speed * m.speedK * ramp * near * sec;
  } else if (m.phase === 'sink') {
    const near = clamp((m.floor - m.y) / (2 * m.r), 0.3, 1);
    m.y += speed * SINK_SCALE * m.speedK * ramp * near * sec;
  }
  const w = m.swayW * k; // rad per ms
  m.x += m.swayA * w * Math.cos(w * clockMs + m.swayPh) * SWAY_BY_PHASE[m.phase] * dt;
}

/** Phase changes once the blob has moved and been confined. */
function advance(m, { k, rng, canLeave, onLeave }) {
  if (m.phase === 'rest' && m.t >= m.dur && canLeave()) {
    m.phase = 'rise';
    m.t = 0;
    onLeave();
  } else if (m.phase === 'rise' && m.y <= m.ceil + 0.5) {
    m.phase = 'pool';
    m.t = 0;
    m.dur = between(rng, POOL_MS) / k;
  } else if (m.phase === 'pool' && m.t >= m.dur) {
    m.phase = 'sink';
    m.t = 0;
  } else if (m.phase === 'sink' && m.y >= m.floor - 0.5) {
    m.phase = 'rest';
    m.t = 0;
    m.dur = between(rng, REST_MS) / k;
  }
}

/** How squashed a rising blob should be: round near the ends, an oval in the middle third. */
function squashTarget(m) {
  if (m.phase !== 'rise' || m.floor <= m.ceil) return 1;
  const p = (m.floor - m.y) / (m.floor - m.ceil);
  const s = smoothstep(0.15, 0.35, p) * (1 - smoothstep(0.65, 0.85, p));
  return 1 - (1 - SQ_MIN) * s;
}

/**
 * The wax: `count` blobs resting in the base, leaving one at a time, plus the base dome.
 * blobs[i] = { x, y, r, phase, t, sq, ... } (sq = height / width, 1 = round, down to 0.6 mid-rise;
 * the width stays r, so the circle of radius r always contains the drawn oval).
 * base = { y, swell }: swell 0..1, y = the top of the warm dome in the base.
 * drops = tiny droplets rising now and then: [{ x, y, r, ... }] (r 3..6), gone at the cap.
 * warm: fast-forward WARM_START_MS at creation (in MAX_FRAME_DELTA_MS steps, with this rng), so
 * the lamp opens mid-flow instead of warming up for a minute or two like a real lamp. Off by
 * default here; Lamp.js passes LAMP_WARM_START.
 */
export function createWax({ profile, count = LAMP_WAX_COUNT, rng = Math.random, reduced = false, warm = false }) {
  const k = reduced ? REDUCED_SPEED : 1;
  const w = bodyWidth(profile);
  const blobs = [];
  for (let i = 0; i < count; i++) {
    const m = makeMover({ profile, r: w * between(rng, WAX_R), rng });
    const range = xRange(profile, m.y, m.r);
    m.x = range.lo + (range.hi - range.lo) * clamp((i + 0.2 + 0.6 * rng()) / count, 0, 1);
    m.dur = (FIRST_LEAVE_MS + i * STAGGER_MS + rng() * STAGGER_MS * 0.5) / k;
    m.sq = 1;
    blobs.push(m);
  }
  const wax = {
    blobs,
    drops: [],
    base: { y: profile.bottom, swell: 0 },
    profile,
    reduced,
    timeMs: 0,
    lastLeaveMs: -1e9,
    nextDropMs: between(rng, DROP_EVERY_MS) / k,
  };
  updateBase(wax);
  if (warm) for (let t = 0; t < WARM_START_MS / k; t += MAX_FRAME_DELTA_MS) stepWax(wax, MAX_FRAME_DELTA_MS, rng);
  return wax;
}

function updateBase(wax) {
  const k = wax.reduced ? REDUCED_SPEED : 1;
  const { top, bottom } = wax.profile;
  const swell = 0.5 - 0.5 * Math.cos((2 * Math.PI * wax.timeMs * k) / SWELL_MS);
  wax.base.swell = swell;
  wax.base.y = bottom - (bottom - top) * (BASE_H[0] + (BASE_H[1] - BASE_H[0]) * swell);
}

/** Move the wax on by dtMs (capped at MAX_FRAME_DELTA_MS; a non-finite dt is ignored). Mutates wax. */
export function stepWax(wax, dtMs, rng = Math.random) {
  if (!Number.isFinite(dtMs)) return; // NaN would poison every position for good
  const dt = clamp(dtMs, 0, MAX_FRAME_DELTA_MS);
  const k = wax.reduced ? REDUCED_SPEED : 1;
  wax.timeMs += dt;
  const ctx = {
    clockMs: wax.timeMs,
    speed: LAMP_RISE_PX_S * k,
    k,
    rng,
    canLeave: () => wax.timeMs - wax.lastLeaveMs >= LEAVE_GAP_MS / k,
    onLeave: () => {
      wax.lastLeaveMs = wax.timeMs;
    },
  };
  const ease = 1 - Math.exp(-dt / SQ_EASE_MS);
  for (const b of wax.blobs) {
    live(b, dt, ctx);
    confine(wax.profile, b);
    advance(b, ctx);
    b.sq = clamp(b.sq + (squashTarget(b) - b.sq) * ease, SQ_MIN, 1);
  }
  updateBase(wax);
  stepDrops(wax, dt, k, rng);
}

/**
 * Tiny droplets: now and then one leaves the base dome, rises slowly with a little sway, and is
 * gone (merged into the pool) once it reaches the cap. wax.drops = [{ x, y, r, ... }].
 */
function stepDrops(wax, dt, k, rng) {
  const { profile } = wax;
  if (wax.timeMs >= wax.nextDropMs) {
    wax.nextDropMs = wax.timeMs + between(rng, DROP_EVERY_MS) / k;
    const r = between(rng, DROP_R);
    const s = span(profile, r);
    if (s) {
      const y = clamp(wax.base.y + rng() * (s.floor - wax.base.y), s.ceil, s.floor);
      const range = xRange(profile, y, r);
      if (range) {
        wax.drops.push({
          x: range.lo + rng() * (range.hi - range.lo),
          y,
          r,
          ceil: s.ceil,
          floor: s.floor,
          swayA: bodyWidth(profile) * SWAY * 0.5,
          swayW: (2 * Math.PI) / between(rng, SWAY_PERIOD_MS), // rad per ms
          swayPh: rng() * 2 * Math.PI,
        });
      }
    }
  }
  const speed = LAMP_RISE_PX_S * DROP_SPEED * k;
  for (const d of wax.drops) {
    const w = d.swayW * k;
    d.y -= (speed * dt) / 1000;
    d.x += d.swayA * w * Math.cos(w * wax.timeMs + d.swayPh) * dt;
    confine(profile, d);
  }
  wax.drops = wax.drops.filter((d) => d.y > d.ceil + 0.5);
}

/**
 * The dog-blob: a round bubble of radius r (shrunk if the glass is too small for it) that lives
 * the wax's life at LAMP_DOG_SPEED_SCALE. Starts mid-glass, rising, so it's in view at once.
 * vx, vy = the drift from a poke (px/s); jiggleT = ms of poke jiggle left.
 */
export function createDogBlob({ profile, r, rng = Math.random, reduced = false }) {
  const m = makeMover({ profile, r, rng });
  m.y = Math.round((m.ceil + m.floor) / 2);
  const range = xRange(profile, m.y, m.r) ?? xRange(profile, (m.y = m.ceil), m.r);
  m.x = (range.lo + range.hi) / 2 + (rng() - 0.5) * 0.2 * (range.hi - range.lo);
  m.phase = 'rise';
  m.t = EASE_IN_MS;
  return {
    ...m,
    vx: 0,
    vy: 0,
    jiggleT: 0,
    wobblePh: rng() * 2 * Math.PI,
    profile,
    reduced,
    timeMs: 0,
  };
}

/** Move the dog on by dtMs (capped at MAX_FRAME_DELTA_MS; a non-finite dt is ignored): its life plus any poke drift. */
export function stepDogBlob(dog, dtMs, rng = Math.random) {
  if (!Number.isFinite(dtMs)) return;
  const dt = clamp(dtMs, 0, MAX_FRAME_DELTA_MS);
  const k = dog.reduced ? REDUCED_SPEED : 1;
  dog.timeMs += dt;
  const ctx = {
    clockMs: dog.timeMs,
    speed: LAMP_RISE_PX_S * LAMP_DOG_SPEED_SCALE * k,
    k,
    rng,
    canLeave: () => true,
    onLeave: () => {},
  };
  live(dog, dt, ctx);
  dog.x += (dog.vx * dt) / 1000;
  dog.y += (dog.vy * dt) / 1000;
  const decay = Math.pow(0.5, dt / LAMP_POKE_DECAY_MS);
  dog.vx *= decay;
  dog.vy *= decay;
  const { movedX, movedY } = confine(dog.profile, dog);
  if (movedX) dog.vx = 0; // pushed into the glass: the drift stops there
  if (movedY) dog.vy = 0;
  advance(dog, ctx);
  dog.jiggleT = Math.max(0, dog.jiggleT - dt);
}

/**
 * A poke at (px, py), in lamp-image px. A hit (within the bubble) pushes the dog away from the
 * finger and starts the jiggle, and returns true; a miss changes nothing and returns false.
 */
export function pokeDog(dog, px, py) {
  const dx = dog.x - px;
  const dy = dog.y - py;
  const d = Math.hypot(dx, dy);
  if (d > dog.r) return false;
  const push = LAMP_POKE_PUSH * (dog.reduced ? REDUCED_SPEED : 1);
  const [ux, uy] = d > 0 ? [dx / d, dy / d] : [0, -1]; // dead centre: float up
  dog.vx = ux * push;
  dog.vy = uy * push;
  dog.jiggleT = LAMP_JIGGLE_MS;
  return true;
}

/**
 * The dog's rim scale at time tMs: { sx, sy }. A slow idle wobble (+/- LAMP_WOBBLE) plus a
 * springy jiggle that dies away over LAMP_JIGGLE_MS after a poke. With reduced motion: half the
 * idle wobble and one soft squish instead of the jiggle, never more than 3% either way.
 */
export function dogWobble(dog, tMs) {
  const k = dog.reduced ? REDUCED_SPEED : 1;
  const idle = LAMP_WOBBLE * k;
  let sx = 1 + idle * Math.sin((2 * Math.PI * tMs * k) / IDLE_WOBBLE_MS[0] + dog.wobblePh);
  let sy = 1 + idle * Math.sin((2 * Math.PI * tMs * k) / IDLE_WOBBLE_MS[1] + dog.wobblePh + 1.7);
  if (dog.jiggleT > 0) {
    const left = dog.jiggleT / LAMP_JIGGLE_MS;
    let a;
    if (dog.reduced) {
      a = (0.03 - idle) * left;
    } else {
      const elapsed = LAMP_JIGGLE_MS - dog.jiggleT;
      a = LAMP_JIGGLE * left * left * Math.sin((2 * Math.PI * elapsed) / JIGGLE_PERIOD_MS);
    }
    sx += a;
    sy -= a;
  }
  return { sx, sy };
}
