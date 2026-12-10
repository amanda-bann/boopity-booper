// The Lamp wax renderer driven against a small fake of the Phaser scene APIs it uses.
// Phaser itself is mocked (it needs a browser), as in sprint-scene.test.js.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';

vi.mock('phaser', () => ({
  default: {
    WEBGL: 2,
    CANVAS: 1,
    GameObjects: { Shader: class {} },
    Display: {
      BaseShader: class {
        constructor(key, fragmentSrc, vertexSrc, uniforms) {
          Object.assign(this, { key, fragmentSrc, vertexSrc, uniforms });
        }
      },
    },
    Textures: { FilterMode: { LINEAR: 0, NEAREST: 1 } },
  },
}));

import { createWaxView, liquidColour } from '../src/fx/lampWax.js';
import { createWax, stepWax } from '../src/logic/lampSim.js';
import { LAMP_WAX_FPS } from '../src/config.js';

const profile = JSON.parse(readFileSync(new URL('../public/assets/lamp/glass.json', import.meta.url))).glass;

// ---- fakes -----------------------------------------------------------------

/** A game object: every setX(...) and every other call returns itself, so chains work. */
function fakeGO(props = {}) {
  const calls = [];
  const o = { visible: true, destroyed: false, mask: null, calls, ...props };
  const proxy = new Proxy(o, {
    get(t, p) {
      if (p in t) return t[p];
      if (typeof p !== 'string') return undefined;
      return (...a) => {
        calls.push([p, ...a]);
        if (p === 'destroy') t.destroyed = true;
        if (p === 'setMask') t.mask = a[0];
        if (p === 'setVisible') t.visible = a[0];
        if (p.startsWith('create') && p.endsWith('Mask')) return { kind: p };
        return proxy;
      };
    },
  });
  return proxy;
}

function fakeShader() {
  const s = fakeGO({
    program: {},
    uniforms: {},
    renders: 0,
    rtt: false,
    texture: { setFilter: vi.fn() },
    setUniform(key, value) {
      s.uniforms[key] = value;
      return s;
    },
    // Like Phaser 3.90: the first call makes the texture and renders; a second call throws.
    setRenderToTexture: vi.fn(() => {
      if (s.rtt) throw new TypeError("Cannot read properties of undefined (reading 'pipelines')");
      s.rtt = true;
      s.renders += 1;
      return s;
    }),
    load: vi.fn(),
    flush: vi.fn(() => {
      s.renders += 1;
    }),
  });
  return s;
}

const fakeCtx = () =>
  new Proxy(
    { createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) },
    { get: (t, p) => (p in t ? t[p] : () => {}), set: () => true },
  );

function fakeScene({ type = 2, shaderThrows = false, hasMask = true } = {}) {
  const made = { shaders: [], images: [], graphics: [] };
  const scene = {
    made,
    game: { renderer: { type, pipelines: { clear: vi.fn(), rebind: vi.fn() } } },
    add: {
      shader: vi.fn(() => {
        if (shaderThrows) throw new Error('Fragment shader failed to compile');
        const s = fakeShader();
        made.shaders.push(s);
        return s;
      }),
      image: vi.fn(() => {
        const i = fakeGO();
        made.images.push(i);
        return i;
      }),
      graphics: vi.fn(() => {
        const g = fakeGO();
        made.graphics.push(g);
        return g;
      }),
    },
    make: {
      image: vi.fn(() => fakeGO()),
      graphics: vi.fn(() => fakeGO()),
    },
    textures: {
      exists: (k) => (k === 'lamp-glass' ? hasMask : false),
      get: () => ({ getSourceImage: () => ({}) }),
      createCanvas: vi.fn((key, w, h) => ({ key, width: w, height: h, context: fakeCtx(), refresh: vi.fn() })),
      remove: vi.fn(),
    },
  };
  return scene;
}

const VIEW = { x: 228, y: 65, width: 264, height: 1150, profile, reduced: false };
const seq = () => {
  let s = 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
};

function liveWax() {
  const rng = seq();
  const wax = createWax({ profile, rng });
  stepWax(wax, 16, rng);
  return wax;
}

// ---- tests -----------------------------------------------------------------

describe('createWaxView', () => {
  // The fallback warns once on purpose; keep the test output clean.
  beforeEach(() => vi.spyOn(console, 'warn').mockImplementation(() => {}));
  afterEach(() => vi.restoreAllMocks());

  it('uses circles when the renderer is Canvas', () => {
    const scene = fakeScene({ type: 1 });
    const view = createWaxView(scene, VIEW);
    expect(view.kind).toBe('circles');
    expect(scene.add.shader).not.toHaveBeenCalled();
    expect(view.draw(liveWax(), 16)).toBe(true);
    const g = scene.made.graphics[0];
    expect(g.calls.some(([m]) => m === 'fillEllipse')).toBe(true);
    // Canvas can't use a bitmap mask: the circles are clipped to the glass polygon.
    expect(g.mask).toEqual({ kind: 'createGeometryMask' });
  });

  it('falls back to circles when the shader throws', () => {
    const scene = fakeScene({ shaderThrows: true });
    const view = createWaxView(scene, VIEW);
    expect(view.kind).toBe('circles');
    expect(view.draw(liveWax(), 16)).toBe(true);
    // Under WebGL the circles are clipped by the glass mask texture.
    expect(scene.made.graphics[0].mask).toEqual({ kind: 'createBitmapMask' });
  });

  it('falls back to circles when the shader program is missing', () => {
    const scene = fakeScene();
    scene.add.shader = vi.fn(() => {
      const s = fakeShader();
      s.program = null;
      scene.made.shaders.push(s);
      return s;
    });
    expect(createWaxView(scene, VIEW).kind).toBe('circles');
    expect(scene.made.shaders[0].destroyed).toBe(true);
  });

  it('uses circles when asked to (forceCircles)', () => {
    const view = createWaxView(fakeScene(), { ...VIEW, forceCircles: true });
    expect(view.kind).toBe('circles');
  });

  it('uses the shader under WebGL', () => {
    const scene = fakeScene();
    const view = createWaxView(scene, VIEW);
    expect(view.kind).toBe('shader');
    const shader = scene.made.shaders[0];
    // Off the display list: Phaser never renders it by itself, only on a redraw.
    expect(shader.calls.some(([m]) => m === 'removeFromDisplayList')).toBe(true);
    expect(shader.calls).toContainEqual(['setSampler2D', 'uMask', 'lamp-glass', 0]);
    const before = shader.renders;
    const wax = liveWax();
    expect(view.draw(wax, 16)).toBe(true);
    expect(shader.renders).toBe(before + 1);
    // Base dome (2) + wax blobs + drops, at most 12.
    const n = shader.uniforms['uCount.value'];
    expect(n).toBe(Math.min(12, 2 + wax.blobs.length + wax.drops.length));
    const blobs = shader.uniforms['uBlobs.value'];
    expect(blobs).toHaveLength(36);
    const b = wax.blobs[0];
    expect([...blobs.slice(6, 9)]).toEqual([b.x, b.y, b.r].map(Math.fround));
    expect(shader.uniforms['uSq.value'][2]).toBeCloseTo(b.sq ?? 1);
  });

  it('keeps the time uniform small: wrapped, still under 20000 after 10 minutes', () => {
    const scene = fakeScene();
    const view = createWaxView(scene, VIEW);
    const shader = scene.made.shaders[0];
    const times = [];
    const set = shader.setUniform;
    shader.setUniform = (k, v) => {
      if (k === 'uTime.value') times.push(v);
      return set(k, v);
    };
    const rng = seq();
    const wax = createWax({ profile, rng });
    for (let ms = 0; ms < 600_000; ms += 33) {
      stepWax(wax, 33, rng);
      view.draw(wax, 33);
    }
    expect(wax.timeMs).toBeGreaterThan(590_000);
    expect(times.length).toBeGreaterThan(1000);
    for (const t of times) {
      expect(Number.isFinite(t)).toBe(true);
      expect(t).toBeGreaterThanOrEqual(0);
      expect(t).toBeLessThan(20000);
    }
  });

  it('the shader asks for high precision where there is any, and its field is scale-free', () => {
    const scene = fakeScene();
    createWaxView(scene, VIEW);
    const src = scene.add.shader.mock.calls[0][0].fragmentSrc;
    expect(src).toMatch(/#ifdef GL_FRAGMENT_PRECISION_HIGH\s+precision highp float;\s+#else\s+precision mediump float;\s+#endif/);
    // No r * r / |d|^2 (|d|^2 overflows fp16 past ~256 px): each blob's offset is divided by its r first.
    expect(src).not.toMatch(/uBlobs\[i\]\.z \* uBlobs\[i\]\.z/);
    expect(src).toMatch(/\/ uBlobs\[i\]\.z/);
  });

  it('clips the shader with the glass polygon when the mask texture is missing', () => {
    const scene = fakeScene({ hasMask: false });
    const view = createWaxView(scene, VIEW);
    expect(view.kind).toBe('shader');
    expect(scene.made.images[0].mask).toEqual({ kind: 'createGeometryMask' });
    expect(scene.made.shaders[0].uniforms['uHasMask.value']).toBe(0);
  });

  it('redraws at most LAMP_WAX_FPS times a second', () => {
    for (const opts of [{}, { forceCircles: true }]) {
      const scene = fakeScene();
      const view = createWaxView(scene, { ...VIEW, ...opts });
      const wax = liveWax();
      let n = 0;
      for (let i = 0; i < 60; i++) if (view.draw(wax, 16.7)) n++;
      expect(Math.abs(n - LAMP_WAX_FPS)).toBeLessThanOrEqual(1);
    }
  });

  it('never redraws while paused', () => {
    const scene = fakeScene();
    const view = createWaxView(scene, VIEW);
    const shader = scene.made.shaders[0];
    const wax = liveWax();
    view.setPaused(true);
    const before = shader.renders;
    for (let i = 0; i < 120; i++) expect(view.draw(wax, 16.7)).toBe(false);
    expect(shader.renders).toBe(before);
    view.setPaused(false);
    // No catch-up burst after the pause: at most one redraw in the first frame back.
    let n = 0;
    for (let i = 0; i < 2; i++) if (view.draw(wax, 16.7)) n++;
    expect(n).toBeLessThanOrEqual(1);
  });

  it('destroy removes everything it made', () => {
    const scene = fakeScene();
    const view = createWaxView(scene, VIEW);
    view.destroy();
    expect(scene.made.shaders[0].destroyed).toBe(true);
    expect(scene.made.images.every((i) => i.destroyed)).toBe(true);
    expect(scene.textures.remove).toHaveBeenCalled();
    expect(view.draw(liveWax(), 1000)).toBe(false);
  });
});

// Amanda, Dec 9: the bulb in the base lights the liquid, so it glows at the bottom and fades
// darker toward the cap (levels 0 = flat as first built, 1 soft, 2 medium, 3 strong).
describe('liquidColour: the bulb ombre', () => {
  const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  it('level 0 is flat: the same colour and alpha at the bottom and the top', () => {
    expect(liquidColour({ t: 0, edgeMix: 0, glow: 0, level: 0 })).toEqual(liquidColour({ t: 1, edgeMix: 0, glow: 0, level: 0 }));
  });
  it.each([1, 2, 3])('level %i: brighter and more opaque at the bottom than the top', (level) => {
    const bottom = liquidColour({ t: 0, edgeMix: 0, glow: 0, level });
    const top = liquidColour({ t: 1, edgeMix: 0, glow: 0, level });
    expect(lum(bottom)).toBeGreaterThan(lum(top));
    expect(bottom[3]).toBeGreaterThan(top[3]);
  });
  it('stronger levels make a stronger fade', () => {
    const spread = (level) => lum(liquidColour({ t: 0, edgeMix: 0, glow: 0, level })) - lum(liquidColour({ t: 1, edgeMix: 0, glow: 0, level }));
    expect(spread(2)).toBeGreaterThan(spread(1));
    expect(spread(3)).toBeGreaterThan(spread(2));
  });
  it('channels stay within 0..255', () => {
    for (const level of [0, 1, 2, 3]) for (const t of [0, 0.5, 1]) for (const v of liquidColour({ t, edgeMix: 1, glow: 0.45, level })) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(255);
    }
  });
});
