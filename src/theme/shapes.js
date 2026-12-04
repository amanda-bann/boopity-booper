// Pure geometry helpers for the lo-fi UI directions (no Phaser, so Vitest can check them).
// Every "random" shape is seeded: the same seed always gives the same outline, so a
// button never jitters between frames unless a style asks for it on purpose.

/** FNV-1a hash of a string to an unsigned 32-bit seed. */
export function hashString(str) {
  let h = 0x811c9dc5;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Mulberry32: a tiny seeded PRNG. Returns () => number in [0, 1). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A tilt in degrees within ±max, never flatter than ±min (so it always reads as "placed by hand"). */
export function seededAngle(seed, max = 3, min = 0.8) {
  const r = rng(seed ^ 0x9e3779b9);
  const mag = min + r() * Math.max(0, max - min);
  return r() < 0.5 ? -mag : mag;
}

/**
 * Outline of a rounded rectangle centred on (0, 0), as points.
 * radii: one number, or [topLeft, topRight, bottomRight, bottomLeft].
 * step: target spacing between points on the straight edges (so wobble has somewhere to live).
 */
export function roundedRectPoints(w, h, radii = 0, { step = 24, arcSegs = 6 } = {}) {
  const rs = (Array.isArray(radii) ? radii : [radii, radii, radii, radii]).map((r) =>
    Math.max(0, Math.min(r, w / 2, h / 2)),
  );
  const [tl, tr, br, bl] = rs;
  const x0 = -w / 2;
  const y0 = -h / 2;
  const x1 = w / 2;
  const y1 = h / 2;
  const pts = [];
  const edge = (ax, ay, bx, by) => {
    const len = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.round(len / step));
    for (let i = 0; i < n; i++) pts.push({ x: ax + ((bx - ax) * i) / n, y: ay + ((by - ay) * i) / n });
  };
  const arc = (cx, cy, r, from) => {
    if (r <= 0) return pts.push({ x: cx, y: cy });
    for (let i = 0; i <= arcSegs; i++) {
      const a = from + (Math.PI / 2) * (i / arcSegs);
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
  };
  // Clockwise (screen coords) from the top-left corner.
  arc(x0 + tl, y0 + tl, tl, Math.PI);
  edge(x0 + tl, y0, x1 - tr, y0);
  arc(x1 - tr, y0 + tr, tr, -Math.PI / 2);
  edge(x1, y0 + tr, x1, y1 - br);
  arc(x1 - br, y1 - br, br, 0);
  edge(x1 - br, y1, x0 + bl, y1);
  arc(x0 + bl, y1 - bl, bl, Math.PI / 2);
  edge(x0, y1 - bl, x0, y0 + tl);
  return pts;
}

/**
 * Nudge every point outward or inward by seeded noise, smoothed with its neighbours so
 * the line wanders like a pen rather than zig-zagging. amp is the max offset in px.
 */
export function wobble(points, seed, amp = 2.5) {
  if (!points.length || amp <= 0) return points.map((p) => ({ ...p }));
  const r = rng(seed);
  const raw = points.map(() => (r() * 2 - 1) * amp);
  const n = points.length;
  const smooth = raw.map((v, i) => (raw[(i - 1 + n) % n] + v * 2 + raw[(i + 1) % n]) / 4);
  // Push along the direction from the centre (good enough for convex UI shapes).
  return points.map((p, i) => {
    const len = Math.hypot(p.x, p.y) || 1;
    return { x: p.x + (p.x / len) * smooth[i], y: p.y + (p.y / len) * smooth[i] };
  });
}

/** Irregular per-corner radii between min and max (seeded). */
export function irregularRadii(seed, min, max) {
  const r = rng(seed ^ 0x51ed27);
  return [0, 1, 2, 3].map(() => min + r() * (max - min));
}

/** A hand-inked box: irregular corners plus a wandering outline. Centred on (0, 0). */
export function inkBoxPoints(w, h, seed, { amp = 2.5, rMin = 8, rMax = 24, step = 22 } = {}) {
  return wobble(roundedRectPoints(w, h, irregularRadii(seed, rMin, rMax), { step }), seed, amp);
}

/**
 * A luggage-tag outline: square-ish on the right, clipped corners on the left.
 * Centred on (0, 0). notch is how far the clipped corners cut in.
 */
export function tagPoints(w, h, notch = 26, r = 10) {
  const x0 = -w / 2;
  const x1 = w / 2;
  const y0 = -h / 2;
  const y1 = h / 2;
  const n = Math.min(notch, h / 2, w / 3);
  return [
    { x: x0 + n, y: y0 },
    ...arcPts(x1 - r, y0 + r, r, -Math.PI / 2),
    ...arcPts(x1 - r, y1 - r, r, 0),
    { x: x0 + n, y: y1 },
    { x: x0, y: y1 - n },
    { x: x0, y: y0 + n },
  ];
}

function arcPts(cx, cy, r, from, segs = 5) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const a = from + (Math.PI / 2) * (i / segs);
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return pts;
}

/** Grow a shape about its centre by d px in each direction (approximate, for convex shapes). */
export function grow(points, d) {
  return points.map((p) => {
    const len = Math.hypot(p.x, p.y) || 1;
    return { x: p.x + (p.x / len) * d, y: p.y + (p.y / len) * d };
  });
}

/** Rotate points about (0, 0) by deg, then move them to (cx, cy). */
export function place(points, cx = 0, cy = 0, deg = 0) {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return points.map((p) => ({ x: cx + p.x * c - p.y * s, y: cy + p.x * s + p.y * c }));
}

/** Seeded speckle positions for a grain tile: [{ x, y, r }] inside size×size. */
export function grainDots(size, count, seed, maxR = 1.2) {
  const r = rng(seed);
  return Array.from({ length: count }, () => ({ x: r() * size, y: r() * size, r: 0.4 + r() * (maxR - 0.4) }));
}

/** An ellipse outline centred on (0, 0), as n points (pair with wobble() for a hand-drawn loop). */
export function ellipsePoints(rx, ry, n = 40) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { x: Math.cos(a) * rx, y: Math.sin(a) * ry };
  });
}
