// Fireflies: soft glowing dots that drift slowly upward and fade in and out, behind
// everything except the painted background. From Amanda's visual style handoff
// (aesthetics/boopity-boopers-visual-style-handoff.md, task 3). Work in progress.
//
// Dev switch to compare: ?fireflies=0..3 (0 = off, 1 = few and faint, 2 = medium, 3 = more and brighter: the current pick).
// Chill gets a slower, lavender-tinted version. Reduced motion: no drift, half as many.
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { prefersReducedMotion } from '../ui.js';

const TEXTURE = 'softGlow';
const DEPTH = -50; // above the background (-100), below the dogs, UI and boop effects

export const FIREFLY_LEVELS = {
  0: null,
  1: { max: 12, frequency: 450, alpha: 0.55, scale: [0.35, 0.8] },
  2: { max: 20, frequency: 320, alpha: 0.75, scale: [0.4, 1] },
  3: { max: 30, frequency: 220, alpha: 0.9, scale: [0.45, 1.2] },
};
const DEFAULT_LEVEL = 3; // Amanda picked 3, Dec 6

function level() {
  const q = import.meta.env?.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).get('fireflies');
  return q != null && q !== false && q in FIREFLY_LEVELS ? FIREFLY_LEVELS[q] : FIREFLY_LEVELS[DEFAULT_LEVEL];
}

/** A soft round glow, warm white in the middle fading to transparent gold. Made once. */
function ensureTexture(scene) {
  if (!scene.textures?.exists) return false;
  if (scene.textures.exists(TEXTURE)) return true;
  const size = 48, r = size / 2;
  const tex = scene.textures.createCanvas?.(TEXTURE, size, size);
  const ctx = tex?.getContext?.();
  const g = ctx?.createRadialGradient?.(r, r, 0, r, r, r);
  if (!g) return false; // no real canvas (e.g. the scene tests): skip quietly
  g.addColorStop(0, 'rgba(255, 244, 214, 1)');
  g.addColorStop(0.25, 'rgba(255, 226, 160, 0.75)');
  g.addColorStop(0.6, 'rgba(255, 210, 130, 0.22)');
  g.addColorStop(1, 'rgba(255, 210, 130, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  tex.refresh();
  return true;
}

/** Add drifting fireflies to a scene. Returns the emitter (or null when off). */
export function addFireflies(scene, { chill = false } = {}) {
  const L = level();
  if (!L || !scene.add?.particles || !ensureTexture(scene)) return null;
  const still = prefersReducedMotion();
  const slow = chill ? 0.6 : 1;
  const emitter = scene.add.particles(0, 0, TEXTURE, {
    x: { min: 0, max: GAME_WIDTH },
    y: { min: GAME_HEIGHT * 0.1, max: GAME_HEIGHT },
    lifespan: { min: 4500 / slow, max: 7500 / slow },
    speedX: still ? 0 : { min: -8 * slow, max: 8 * slow },
    speedY: still ? 0 : { min: -16 * slow, max: -3 * slow },
    scale: { min: L.scale[0], max: L.scale[1] },
    // Fade in, glow, fade out over each firefly's life (t goes 0 -> 1).
    alpha: { onEmit: () => 0, onUpdate: (p, k, t) => Math.sin(t * Math.PI) * L.alpha },
    tint: chill ? 0xd9c8ff : 0xffffff, // lavender in Chill
    blendMode: 'ADD',
    frequency: L.frequency / (still ? 0.5 : 1),
    maxAliveParticles: still ? Math.ceil(L.max / 2) : L.max,
  });
  emitter.setDepth(DEPTH);
  // Start with some already glowing, so the screen isn't empty for the first few seconds.
  emitter.fastForward(5000);
  return emitter;
}
