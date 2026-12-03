// Dev tool output: nose marks in the shape dogs.json uses. Pure, so it is easy to test.

const round3 = (v) => Math.round(v * 1000) / 1000;

/** { x, y, r } rounded to 3 decimals and kept in 0-1 (r above 0). */
export function roundNose(nose) {
  const unit = (v) => Math.min(1, Math.max(0, round3(v)));
  return { x: unit(nose.x), y: unit(nose.y), r: Math.max(0.001, unit(nose.r)) };
}

/**
 * entries: [{ key, nose }] (nose may be null for photos not marked yet; they are skipped).
 * Returns pretty JSON lines ready to paste into dogs.json photo entries.
 */
export function formatNoseExport(entries) {
  return (
    '[\n' +
    entries
      .filter((e) => e && e.nose)
      .map((e) => `  { "key": ${JSON.stringify(String(e.key))}, "nose": ${JSON.stringify(roundNose(e.nose))} }`)
      .join(',\n') +
    '\n]'
  );
}
