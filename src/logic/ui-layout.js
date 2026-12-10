// Pure layout helpers for the UI screens (no Phaser). Rects are { x, y, w, h } with x, y top-left.

/** Width of one start-screen mode tag: the widest label (or the tap height) plus padding. */
export const modeTagWidth = (labelWidths, hitH, pad) => Math.max(hitH, ...labelWidths) + pad * 2 + 16;

export const rectsOverlap = (a, b) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export const rectInside = (inner, outer) =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.w <= outer.x + outer.w &&
  inner.y + inner.h <= outer.y + outer.h;

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Pick a random top-left spot for a box of `size` ({ w, h }) that lies fully inside
 * `bounds`, overlaps none of the `avoid` rects, and (when `last` is given) is at least
 * `minMove` away from the last spot. If no random try meets the distance rule, the
 * valid spot farthest from `last` is used (still never equal to it when another valid
 * spot exists). Returns null when the box cannot fit at all.
 */
export function pickSpot({ bounds, size, avoid = [], last = null, minMove = 0, rng = Math.random, tries = 40 }) {
  const spanX = bounds.w - size.w;
  const spanY = bounds.h - size.h;
  if (spanX < 0 || spanY < 0) return null;
  const valid = (p) => !avoid.some((r) => rectsOverlap({ x: p.x, y: p.y, w: size.w, h: size.h }, r));
  let best = null;
  let bestD = -1;
  for (let i = 0; i < tries; i++) {
    const p = { x: Math.round(bounds.x + rng() * spanX), y: Math.round(bounds.y + rng() * spanY) };
    if (!valid(p)) continue;
    if (!last) return p;
    const d = dist(p, last);
    if (d >= minMove) return p;
    if (d > bestD) (best = p), (bestD = d);
  }
  // Deterministic fallbacks: the corners and centre of the allowed area.
  const corners = [
    { x: bounds.x, y: bounds.y },
    { x: bounds.x + spanX, y: bounds.y },
    { x: bounds.x, y: bounds.y + spanY },
    { x: bounds.x + spanX, y: bounds.y + spanY },
    { x: Math.round(bounds.x + spanX / 2), y: Math.round(bounds.y + spanY / 2) },
  ];
  for (const p of corners) {
    if (!valid(p)) continue;
    const d = last ? dist(p, last) : Infinity;
    if (d > bestD) (best = p), (bestD = d);
  }
  return best;
}

/**
 * Wrap items of the given widths into centred rows no wider than `maxWidth`.
 * Returns { rows: [[index...]], positions: [{ x, y, w, h }] (per item, top-left), height }.
 * An item wider than maxWidth is clamped to maxWidth and gets its own row.
 */
export function wrapRows(widths, { maxWidth, rowHeight, gap = 0, rowGap = gap, x = 0, y = 0 }) {
  const rows = [];
  let row = [];
  let rowW = 0;
  widths.forEach((raw, i) => {
    const w = Math.min(raw, maxWidth);
    const next = row.length ? rowW + gap + w : w;
    if (row.length && next > maxWidth) {
      rows.push(row);
      row = [i];
      rowW = w;
    } else {
      row.push(i);
      rowW = next;
    }
  });
  if (row.length) rows.push(row);

  const positions = new Array(widths.length);
  rows.forEach((r, ri) => {
    const total = r.reduce((s, i) => s + Math.min(widths[i], maxWidth), 0) + gap * (r.length - 1);
    let cx = x + (maxWidth - total) / 2;
    const cy = y + ri * (rowHeight + rowGap);
    for (const i of r) {
      const w = Math.min(widths[i], maxWidth);
      positions[i] = { x: cx, y: cy, w, h: rowHeight };
      cx += w + gap;
    }
  });
  const height = rows.length ? rows.length * rowHeight + (rows.length - 1) * rowGap : 0;
  return { rows, positions, height };
}

/** Scale that fits a w x h image inside maxW x maxH (never upscales past 1 unless allowUpscale). */
export function fitScale(w, h, maxW, maxH, allowUpscale = true) {
  if (!w || !h) return 1;
  const s = Math.min(maxW / w, maxH / h);
  return allowUpscale ? s : Math.min(1, s);
}

/** A tap size in game px: the design size, or more when the canvas is scaled down (min CSS px). */
export const minTapGamePx = (designPx, cssToGame, minCss = 46) => Math.max(designPx, Math.ceil(minCss * cssToGame));

/**
 * Shorten `label` with an ellipsis until measure(text) <= maxWidth. Text is never
 * scaled down (that would break the minimum text size); it is cut instead.
 */
export function truncateToWidth(label, maxWidth, measure) {
  if (measure(label) <= maxWidth) return label;
  const chars = Array.from(label);
  for (let n = chars.length - 1; n > 0; n--) {
    const t = chars.slice(0, n).join('').trimEnd() + '…';
    if (measure(t) <= maxWidth) return t;
  }
  return '…';
}

/**
 * Where the logo goes and how tall it may be. `bottomLimit` is the lowest y the logo may
 * reach (picker top minus Tek's minimum area). Prefers the full layout (below the mute
 * button); when that would make the logo shorter than the compact layout allows, the logo
 * moves up beside the mute button, narrow enough to clear it.
 */
export function logoLayout({ bottomLimit, aspect, top, maxH, minH, compactTop, compactMaxW, contentW }) {
  const fullH = Math.min(maxH, contentW / aspect, bottomLimit - top);
  const compactH = Math.min(compactMaxW / aspect, maxH, bottomLimit - compactTop);
  if (fullH >= compactH && fullH >= minH) return { top, maxW: contentW, maxH: fullH };
  return { top: compactTop, maxW: compactMaxW, maxH: Math.max(minH, compactH) };
}
