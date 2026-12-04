// Sprint HUD spacing: keeps "Time 29" and "Boops 0" apart whatever the font's widths.

/**
 * Wider fonts push "Time 29" into "Boops 0" in Sprint's HUD. Move the score right (never
 * left of where Sprint put it) so the widest values keep a gap, measured with samples.
 * Returns the sample sizes so the stickers can sit behind them.
 */
export function spreadHud(timeText, scoreText, gap = 44) {
  const measure = (t, sample) => {
    const old = t.text;
    const w = t.setText(sample).width;
    const h = t.height;
    t.setText(old);
    return { w, h };
  };
  const tm = measure(timeText, 'Time 88');
  const sm = measure(scoreText, 'Boops 888');
  const minX = timeText.x + tm.w + gap + sm.w / 2;
  if (scoreText.x < minX) scoreText.x = minX;
  return { tm, sm };
}
