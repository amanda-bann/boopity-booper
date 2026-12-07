// Chill mode logic: no Phaser, so it can be unit tested.

/**
 * Which move comes next: mostly 'float', with a 'peek' after every min..max floats
 * (never two peeks in a row). next() returns 'float' or 'peek'.
 */
export function movePlanner({ min, max, rng = Math.random }) {
  const draw = () => min + Math.floor(rng() * (max - min + 1));
  let floatsLeft = draw();
  return {
    next() {
      if (floatsLeft > 0) {
        floatsLeft -= 1;
        return 'float';
      }
      floatsLeft = draw();
      return 'peek';
    },
  };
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
export const resolveMode = (saved, enabled) => (enabled && saved === 'chill' ? 'chill' : 'sprint');
