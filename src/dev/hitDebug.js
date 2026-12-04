// Dev-only (open the game with ?hitbox). Loaded with a dynamic import inside an
// import.meta.env.DEV check, so it is never part of the production build.
//
// Shows the real nose hitbox, marks every tap (green = boop, red = miss) and keeps a
// running tally on screen of misses that WOULD have landed if the tap had been
// tested against where the nose was a little earlier (tap latency / moving target).
import { noseCentre, noseRadius } from '../logic/hitbox.js';

const LAGS_MS = [50, 100, 150];
const HISTORY_MS = 250;

export function attachHitDebug(scene, { minHitboxCss, cssToGame, mouseScale = 1, minHitboxMouseCss = minHitboxCss }) {
  const g = scene.add.graphics().setDepth(10_000);
  const marks = scene.add.graphics().setDepth(10_001);
  const label = scene.add
    .text(16, scene.scale.height - 16, '', { fontFamily: 'monospace', fontSize: '22px', color: '#000', backgroundColor: '#ffffffcc' })
    .setOrigin(0, 1)
    .setDepth(10_002);
  const history = []; // { t, x, y, r }
  const tally = { hits: 0, misses: 0, lateHits: { 50: 0, 100: 0, 150: 0 }, far: 0 };
  const now = () => scene.game.loop.time;
  let mouse = !scene.sys.game.device.input.touch; // drawn circle follows the last input type

  function sample() {
    const s = scene.sprite;
    if (!s) return null;
    const c = noseCentre(s, scene.photo.nose);
    const r = noseRadius(s, scene.photo.nose, { minHitboxCss, cssToGame: cssToGame(scene), mouse, mouseScale, minHitboxMouseCss });
    return { t: now(), x: c.x, y: c.y, r };
  }

  function show() {
    const { hits, misses, lateHits, far } = tally;
    label.setText(
      `boops ${hits}  misses ${misses}\n` +
        `misses that land if tested ${LAGS_MS.map((l) => `${l}ms earlier: ${lateHits[l]}`).join(', ')}\n` +
        `misses nowhere near: ${far}`,
    );
  }
  show();

  return {
    update() {
      const cur = sample();
      if (!cur) return;
      history.push(cur);
      while (history.length && cur.t - history[0].t > HISTORY_MS) history.shift();
      g.clear();
      g.lineStyle(3, 0xff00aa, 1).strokeCircle(cur.x, cur.y, cur.r);
    },
    tap(point, hit, wasMouse = mouse) {
      mouse = wasMouse;
      marks.fillStyle(hit ? 0x00c853 : 0xff1744, 1).fillCircle(point.x, point.y, 7);
      scene.time.delayedCall(1200, () => marks.clear());
      if (hit) {
        tally.hits += 1;
      } else {
        tally.misses += 1;
        const t = now();
        let landed = false;
        for (const lag of LAGS_MS) {
          // The sample closest to `lag` ms ago.
          const past = history.reduce((best, h) => (Math.abs(t - lag - h.t) < Math.abs(t - lag - best.t) ? h : best), history[0]);
          if (past && (point.x - past.x) ** 2 + (point.y - past.y) ** 2 <= past.r ** 2) {
            tally.lateHits[lag] += 1;
            landed = true;
            break; // count each miss once, at the smallest lag that explains it
          }
        }
        if (!landed) tally.far += 1;
      }
      show();
    },
  };
}
