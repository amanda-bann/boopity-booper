// Chill mode logic: no Phaser, so it can be unit tested.

/** Chill's moves. float: across, gentle bob. wave: across, big slow swell. balloon: rises from the
 * bottom. peek: rises into view in place. edge: slides in from a side for a look. */
export const MOVES = ['float', 'wave', 'balloon', 'peek', 'edge'];

/**
 * Which move comes next: a weighted random pick that never repeats the previous move.
 * weights = { float: 3, wave: 2, ... } (missing moves are never picked). next() returns a move name.
 */
export function movePlanner({ weights, rng = Math.random }) {
  let last = null;
  return {
    next() {
      const options = Object.entries(weights).filter(([m, w]) => w > 0 && m !== last);
      const total = options.reduce((t, [, w]) => t + w, 0);
      let r = rng() * total;
      let pick = options[options.length - 1][0];
      for (const [m, w] of options) {
        if (r < w) {
          pick = m;
          break;
        }
        r -= w;
      }
      last = pick;
      return pick;
    },
  };
}

/** Speed for one pass (screen widths per second): min..max, and now and then a zoomie. */
export function passSpeed({ min, max, zoomChance, zoom, rng = Math.random }) {
  if (rng() < zoomChance) return zoom;
  return min + rng() * (max - min);
}

/** A balloon: starts fully below the screen at a random x, rising with a slight sideways drift. */
export function balloonStart({ bounds, hh, height, driftDeg, rng = Math.random }) {
  const x = bounds.minX + rng() * Math.max(0, bounds.maxX - bounds.minX);
  const a = ((rng() * 2 - 1) * driftDeg * Math.PI) / 180;
  return { x, y: height + hh, dx: Math.sin(a), dy: -Math.cos(a) };
}

/** One balloon step: rise, bouncing softly off the sides; done once fully above the screen. */
export function balloonStep(p, dist, { bounds, hh }) {
  let x = p.x + p.dx * dist;
  const y = p.y + p.dy * dist;
  let dx = p.dx;
  if (x < bounds.minX) {
    x = bounds.minX;
    dx = Math.abs(dx);
  } else if (x > bounds.maxX) {
    x = bounds.maxX;
    dx = -Math.abs(dx);
  }
  return { ...p, x, y, dx, done: y + hh < 0 };
}

/**
 * A side peek: off-screen start and the in-view spot, showing `show` of the dog's width, and
 * always far enough in that the nose is at least `noseMargin` px inside the screen.
 * noseDx = the nose's x offset from the dog's centre (px; negative = left of centre).
 */
export function edgePeek({ bounds, hw, width, show, noseDx = 0, noseMargin = 70, rng = Math.random }) {
  const left = rng() < 0.5;
  const y = bounds.minY + rng() * Math.max(0, bounds.maxY - bounds.minY);
  let inX = left ? -hw + 2 * hw * show : width + hw - 2 * hw * show;
  if (left) inX = Math.max(inX, noseMargin - noseDx);
  else inX = Math.min(inX, width - noseMargin - noseDx);
  return { side: left ? 'left' : 'right', y, fromX: left ? -hw : width + hw, inX };
}

/**
 * A float-by: enter fully off one side, at a random height inside the play bounds,
 * heading across at up to driftDeg off level. Returns { x, y, dx, dy, side }.
 * bounds = { minX, maxX, minY, maxY } for the dog's centre; hw = half the dog's width.
 */
export function floatStart({ bounds, hw, width, driftDeg, rng = Math.random }) {
  const fromLeft = rng() < 0.5;
  const y = bounds.minY + rng() * Math.max(0, bounds.maxY - bounds.minY);
  const a = ((rng() * 2 - 1) * driftDeg * Math.PI) / 180;
  const dir = fromLeft ? 1 : -1;
  return { x: fromLeft ? -hw : width + hw, y, dx: Math.cos(a) * dir, dy: Math.sin(a), side: fromLeft ? 'left' : 'right' };
}

/**
 * One float step: move along (dx, dy), bouncing softly off the top and bottom of the bounds.
 * done = the dog has left the screen on the far side.
 */
export function floatStep(p, dist, { bounds, hw, width }) {
  let x = p.x + p.dx * dist;
  let y = p.y + p.dy * dist;
  let dy = p.dy;
  if (y < bounds.minY) {
    y = bounds.minY;
    dy = Math.abs(dy);
  } else if (y > bounds.maxY) {
    y = bounds.maxY;
    dy = -Math.abs(dy);
  }
  const done = p.dx > 0 ? x - hw > width : x + hw < 0;
  return { ...p, x, y, dy, done };
}

/** The gentle bob, in px, t seconds into a float. */
export const bobOffset = (t, amp, hz) => amp * Math.sin(2 * Math.PI * hz * t);

/** 'sprint' unless the saved mode is 'chill' (and Chill is on). */
export const availableModes = ({ chill, lamp }) => ['sprint', ...(chill ? ['chill'] : []), ...(lamp ? ['lamp'] : [])];
export const resolveMode = (saved, enabled) => (availableModes(enabled).includes(saved) ? saved : 'sprint');
