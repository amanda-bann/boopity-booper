// Lamp mode: draws the pink liquid and the melting wax inside the lamp's glass.
// The positions come from src/logic/lampSim.js (createWax); this file only renders them.
//
// Two renderers, same look as far as each can:
// - 'shader' (WebGL): a metaball fragment shader. Each wax blob adds r² / |p - c|² to a field
//   (computed as 1 / |(p - c) / r|², so the numbers stay small on 16-bit GPUs);
//   wax where the field reaches 1, with a soft edge, so blobs melt into each other. It renders
//   at half resolution into its own texture (setRenderToTexture) and is OFF the display list, so
//   Phaser never runs it by itself: it runs once per redraw (LAMP_WAX_FPS), and between redraws
//   the last snapshot (an Image of that texture) stays on screen at no shader cost.
// - 'circles' (Canvas, or if the shader fails): soft ellipses, 4 concentric fills at falling alpha.
// Both sit on the same liquid layer (pink, purple toward the glass edge, a warm glow from the
// base), painted once into a canvas texture, and both are clipped to the glass: by the
// 'lamp-glass' mask texture where it exists (WebGL), otherwise by the glass profile polygon.

import Phaser from 'phaser';
import { LAMP_WAX_FPS, LAMP_GLOW_LEVEL } from '../config.js';
import { glassAt } from '../logic/lampSim.js';

// Colours (spec "Look"; the designer tunes these against her lamp).
const WAX_BASE = 0xffd36b; // warm yellow, near the base
const WAX_MID = 0xff8a3d; // orange
const WAX_TOP = 0xf2402e; // coral-red, near the cap
const LIQUID = 0xff2e7e; // hot pink liquid ...
const LIQUID_ALPHA = 0.5; // ... see-through
const LIQUID_EDGE = 0x9b4dca; // purple tint toward the glass edge ...
const EDGE_TINT = 0.4; // ... at most this strong ...
const EDGE_W = 30; // ... fading out over this many px from the edge
const GLOW = 0.45; // warm glow from the base: strength at the bottom ...
const GLOW_H = 0.3; // ... falling off over this share of the glass height
// The bulb ombre (Amanda, Dec 9), per LAMP_GLOW_LEVEL 0..3: how far the bottom lifts toward the
// bulb's light, how far the top deepens, and the liquid's alpha at the bottom / top.
const BULB_LIGHT = 0xffe2c4; // warm light from the bulb
const DEEP_PINK = 0x7a1048; // the liquid far from the bulb
const SHADES = [
  { lift: 0, deep: 0, alphaBottom: LIQUID_ALPHA, alphaTop: LIQUID_ALPHA },
  { lift: 0.18, deep: 0.2, alphaBottom: 0.6, alphaTop: 0.5 },
  { lift: 0.3, deep: 0.35, alphaBottom: 0.7, alphaTop: 0.5 },
  { lift: 0.42, deep: 0.5, alphaBottom: 0.8, alphaTop: 0.5 },
];

const MAX_BLOBS = 12; // the shader's fixed uniform array size
const BASE_R = 0.42; // the base dome: two blobs this share of the bottom width ...
const BASE_LIFT = { shader: 1.28, circles: 1.0 }; // ... centred this many r below its top
const RINGS = [
  [1.3, 0.12],
  [1.15, 0.22],
  [1.0, 0.5],
  [0.85, 0.85],
]; // the circles: [radius scale, alpha], outside in
const SHADER_SCALE = 0.5; // the shader renders at half resolution (the wax is soft anyway)
const BREATHE_RATE = 0.0005; // the glow's breathing, rad per ms ...
// ... so it repeats every this many ms. The time uniform wraps at it: small and continuous, so
// it never overflows a GPU whose mediump float is 16-bit (max 65504, i.e. ~65 s of raw ms).
export const BREATHE_PERIOD_MS = (2 * Math.PI) / BREATHE_RATE;

const rgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const vec3 = (hex) => `vec3(${rgb(hex).map((c) => (c / 255).toFixed(4)).join(', ')})`;
const mixRgb = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const toHex = ([r, g, b]) => (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 uBlobs[${MAX_BLOBS}]; // x, y, r in lamp px
uniform float uSq[${MAX_BLOBS}];   // height / width of each blob
uniform float uCount;
uniform vec4 uBox;      // the glass's bounding box in lamp px: left, top, width, height
uniform vec2 uLamp;     // the lamp image size (the mask covers all of it)
uniform vec2 uGlass;    // the glass top and bottom, lamp px
uniform float uHasMask;
uniform float uTime;    // ms, wrapped at BREATHE_PERIOD_MS
uniform float uBreathe; // 0 with reduced motion
uniform sampler2D uMask;
uniform sampler2D uLiquid; // the liquid layer (premultiplied), over uBox
uniform vec2 resolution;
varying vec2 fragCoord;

const vec3 WAX_BASE = ${vec3(WAX_BASE)};
const vec3 WAX_MID = ${vec3(WAX_MID)};
const vec3 WAX_TOP = ${vec3(WAX_TOP)};

void main() {
  // Phaser draws a render texture flipped, so fragCoord's y-up comes out as y-down on screen.
  vec2 uv = fragCoord / resolution;
  vec2 p = uBox.xy + uv * uBox.zw;
  float inside = uHasMask > 0.5 ? texture2D(uMask, p / uLamp).a : 1.0;
  if (inside <= 0.0) { gl_FragColor = vec4(0.0); return; }

  float f = 0.0;
  for (int i = 0; i < ${MAX_BLOBS}; i++) {
    if (float(i) >= uCount) break;
    // Scale-free: the offset in blob radii, so no big numbers (|d|^2 in px would overflow fp16).
    vec2 d = (p - uBlobs[i].xy) / uBlobs[i].z;
    d.y /= uSq[i];
    f += 1.0 / max(dot(d, d), 0.0001);
  }

  float h = clamp((p.y - uGlass.x) / (uGlass.y - uGlass.x), 0.0, 1.0); // 0 cap .. 1 base
  vec3 wax = h < 0.5 ? mix(WAX_TOP, WAX_MID, h * 2.0) : mix(WAX_MID, WAX_BASE, h * 2.0 - 1.0);
  wax = mix(wax, WAX_BASE, 0.2 * smoothstep(1.0, 6.0, f)); // a lit core, so it reads as soft
  float w = smoothstep(0.85, 1.15, f);
  w *= 1.0 + uBreathe * 0.04 * sin(uTime * ${BREATHE_RATE.toFixed(6)}); // the faintest breathing of the glow

  vec4 liquid = texture2D(uLiquid, uv);
  vec4 col = mix(liquid, vec4(wax, 1.0), clamp(w, 0.0, 1.0)); // wax over liquid, premultiplied
  gl_FragColor = col * inside;
}
`;

let serial = 0;

/** The base dome as two big blobs melting into the glass bottom (lampSim: wax.base). */
function baseBlobs(profile, base, lift) {
  const g = glassAt(profile, profile.bottom);
  const w = g.right - g.left;
  const r = w * BASE_R;
  const y = base.y + r * lift;
  return [
    { x: g.left + w * 0.3, y, r, sq: 1 },
    { x: g.left + w * 0.7, y, r, sq: 1 },
  ];
}

/** The glass's bounding box (lamp px) and its outline as points, for a geometry mask. */
function glassShape(profile) {
  const { rows, top, bottom } = profile;
  const left = Math.floor(Math.min(...rows.map((r) => r[1])));
  const right = Math.ceil(Math.max(...rows.map((r) => r[2])));
  const pts = [
    ...rows.map(([y, l]) => ({ x: l, y })),
    ...rows.map(([y, , r]) => ({ x: r, y })).reverse(),
  ];
  return { box: { left, top, width: right - left, height: bottom - top }, pts };
}

/**
 * The liquid's colour [r, g, b, a] (0..255) at height t (0 = the bottom, 1 = the top of the glass):
 * pink, purple toward the edge (edgeMix 0..1), the base's warm glow (glow 0..1), and the bulb ombre
 * for `level` (Amanda, Dec 9: bright where the bulb is, darker toward the cap).
 */
export function liquidColour({ t, edgeMix, glow, level = LAMP_GLOW_LEVEL }) {
  const s = SHADES[level] ?? SHADES[0];
  let c = mixRgb(rgb(LIQUID), rgb(LIQUID_EDGE), edgeMix);
  c = mixRgb(c, rgb(WAX_BASE), glow);
  c = mixRgb(c, rgb(BULB_LIGHT), s.lift * (1 - t) * (1 - t));
  c = mixRgb(c, rgb(DEEP_PINK), s.deep * t);
  const base = s.alphaBottom + (s.alphaTop - s.alphaBottom) * t;
  const alpha = Math.min(1, base + (1 - base) * glow * 0.6);
  return [...c.map((v) => Math.max(0, Math.min(255, v))), 255 * alpha];
}

/** Paint the liquid layer once into a canvas texture the size of the glass box. */
function paintLiquid(scene, key, profile, box, maskKey, hasMask, level) {
  const tex = scene.textures.createCanvas(key, box.width, box.height);
  const ctx = tex.context;
  const img = ctx.createImageData(box.width, box.height);
  const glassH = profile.bottom - profile.top;
  for (let j = 0; j < box.height; j++) {
    const y = box.top + j + 0.5;
    const g = glassAt(profile, y);
    if (!g) continue;
    const glow = GLOW * Math.exp(-(profile.bottom - y) / (glassH * GLOW_H));
    for (let i = 0; i < box.width; i++) {
      const x = box.left + i + 0.5;
      const edge = Math.min(x - g.left, g.right - x);
      if (edge < 0) continue;
      const t = (profile.bottom - y) / glassH;
      const k = (j * box.width + i) * 4;
      img.data.set(liquidColour({ t, edgeMix: EDGE_TINT * (1 - smooth(0, EDGE_W, edge)), glow, level }), k);
    }
  }
  ctx.putImageData(img, 0, 0);
  if (hasMask) {
    // Trim to the exact glass shape (the profile rows are a little coarser).
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(scene.textures.get(maskKey).getSourceImage(), -box.left, -box.top);
    ctx.globalCompositeOperation = 'source-over';
  }
  tex.refresh();
  return tex;
}

/**
 * The wax view. x, y = the lamp image's top-left in game px; width, height its size (lamp px =
 * game px). draw(wax, dtMs) returns true when it actually redrew (at most LAMP_WAX_FPS a second,
 * never while paused).
 */
export function createWaxView(
  scene,
  { x, y, width, height, profile, reduced = false, forceCircles = false, maskKey = 'lamp-glass', glowLevel = LAMP_GLOW_LEVEL },
) {
  const id = ++serial;
  const webgl = scene.game.renderer.type === Phaser.WEBGL;
  const hasMask = scene.textures.exists(maskKey);
  const { box, pts } = glassShape(profile);
  const liquidKey = `lamp-wax-liquid-${id}`;
  paintLiquid(scene, liquidKey, profile, box, maskKey, hasMask, glowLevel);
  const owned = []; // game objects to destroy, in order

  /** Clip a game object to the glass: the mask texture under WebGL, else the profile polygon. */
  const clip = (go) => {
    let maker;
    if (webgl && hasMask) {
      maker = scene.make.image({ x, y, key: maskKey, add: false }).setOrigin(0, 0);
      go.setMask(maker.createBitmapMask());
    } else {
      maker = scene.make.graphics({ x, y }, false);
      maker.fillStyle(0xffffff, 1).fillPoints(pts, true);
      go.setMask(maker.createGeometryMask());
    }
    owned.push(maker);
  };

  const renderer = (webgl && !forceCircles && tryShader()) || circles();
  const step = 1000 / LAMP_WAX_FPS;
  let acc = step; // the first draw renders at once, so the lamp is never blank
  let paused = false;
  let dead = false;

  function tryShader() {
    const texKey = `lamp-wax-${id}`;
    let shader = null;
    try {
      const sw = Math.ceil(box.width * SHADER_SCALE);
      const sh = Math.ceil(box.height * SHADER_SCALE);
      const base = new Phaser.Display.BaseShader(`lamp-wax-${id}`, FRAG, undefined, {
        uBlobs: { type: '3fv', value: new Float32Array(MAX_BLOBS * 3) },
        uSq: { type: '1fv', value: new Float32Array(MAX_BLOBS).fill(1) },
        uCount: { type: '1f', value: 0 },
        uBox: { type: '4f', value: { x: box.left, y: box.top, z: box.width, w: box.height } },
        uLamp: { type: '2f', value: { x: width, y: height } },
        uGlass: { type: '2f', value: { x: profile.top, y: profile.bottom } },
        uHasMask: { type: '1f', value: hasMask ? 1 : 0 },
        uTime: { type: '1f', value: 0 },
        uBreathe: { type: '1f', value: reduced ? 0 : 1 },
        uMask: { type: 'sampler2D', value: null },
        uLiquid: { type: 'sampler2D', value: null },
      });
      shader = scene.add.shader(base, 0, 0, sw, sh);
      if (!shader?.program) throw new Error('lamp wax shader did not compile');
      shader.removeFromDisplayList(); // never rendered by Phaser's frame loop, only by redraw()
      if (hasMask) shader.setSampler2D('uMask', maskKey, 0);
      shader.setSampler2D('uLiquid', liquidKey, 1);
      // Each uniform holds its own array, filled in place on every redraw.
      const blobs = new Float32Array(MAX_BLOBS * 3);
      const sq = new Float32Array(MAX_BLOBS).fill(1);
      shader.setUniform('uBlobs.value', blobs).setUniform('uSq.value', sq);
      shader.setUniform('uHasMask.value', hasMask ? 1 : 0);
      shader.setRenderToTexture(texKey); // creates the texture (and renders once)
      shader.texture.setFilter(Phaser.Textures.FilterMode.LINEAR); // smooth when scaled up
      const image = scene.add.image(x + box.left, y + box.top, texKey).setOrigin(0, 0);
      image.setDisplaySize(box.width, box.height);
      if (!hasMask) clip(image);
      owned.push(image, shader); // the image goes first: the shader destroys the texture
      // Render the shader into its texture once, as setRenderToTexture does on its first call
      // (calling that again throws in Phaser 3.90: it only sets its renderer on the first call).
      const snapshot = () => {
        const gl = scene.game.renderer;
        gl.pipelines.clear();
        shader.load();
        shader.flush();
        gl.pipelines.rebind();
      };
      return {
        kind: 'shader',
        render(wax) {
          const list = [...baseBlobs(profile, wax.base, BASE_LIFT.shader), ...wax.blobs, ...wax.drops];
          const n = Math.min(MAX_BLOBS, list.length);
          for (let i = 0; i < n; i++) {
            const b = list[i];
            blobs.set([b.x, b.y, b.r], i * 3);
            sq[i] = b.sq ?? 1;
          }
          shader.setUniform('uCount.value', n);
          shader.setUniform('uTime.value', (wax.timeMs ?? 0) % BREATHE_PERIOD_MS);
          snapshot();
        },
      };
    } catch (err) {
      console.warn('Lamp: wax shader unavailable, using soft circles.', err);
      for (const go of owned.splice(0)) go.destroy();
      shader?.destroy();
      if (scene.textures.exists(texKey)) scene.textures.remove(texKey);
      return null;
    }
  }

  function circles() {
    const liquid = scene.add.image(x + box.left, y + box.top, liquidKey).setOrigin(0, 0);
    const g = scene.add.graphics({ x, y });
    clip(g);
    owned.push(liquid, g);
    const [bottom, mid, top] = [rgb(WAX_BASE), rgb(WAX_MID), rgb(WAX_TOP)];
    const colourAt = (py) => {
      const h = Math.min(1, Math.max(0, (py - profile.top) / (profile.bottom - profile.top)));
      return toHex(h < 0.5 ? mixRgb(top, mid, h * 2) : mixRgb(mid, bottom, h * 2 - 1));
    };
    return {
      kind: 'circles',
      render(wax) {
        g.clear();
        const list = [...baseBlobs(profile, wax.base, BASE_LIFT.circles), ...wax.blobs, ...wax.drops];
        for (const b of list) {
          const colour = colourAt(b.y);
          const sq = b.sq ?? 1;
          for (const [k, a] of RINGS) {
            g.fillStyle(colour, a);
            g.fillEllipse(b.x, b.y, 2 * b.r * k, 2 * b.r * sq * k);
          }
        }
      },
    };
  }

  return {
    kind: renderer.kind,
    draw(wax, dtMs) {
      if (paused || dead) return false;
      acc += dtMs;
      if (acc < step) return false;
      acc = Math.min(acc - step, step); // no catch-up burst after a long frame
      renderer.render(wax);
      return true;
    },
    setPaused(on) {
      paused = !!on;
      if (paused) acc = 0;
    },
    destroy() {
      dead = true;
      for (const go of owned.splice(0)) go.destroy();
      scene.textures.remove(liquidKey);
    },
  };
}
