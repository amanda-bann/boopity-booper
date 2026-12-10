// The Lamp scene driven against a small fake of the Phaser scene APIs it uses (the approach of
// tests/sprint-scene.test.js). Phaser is mocked (it needs a browser), and so is the wax view
// (src/fx/lampWax.js needs WebGL): the fake records draw / setPaused / destroy.
import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, afterEach } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Scene: class {
      constructor(key) {
        this.sys = { settings: { key } };
      }
    },
    WEBGL: 2,
    CANVAS: 1,
  },
}));

const views = [];
vi.mock('../src/fx/lampWax.js', () => ({
  createWaxView: vi.fn((scene, opts) => {
    const v = { kind: 'circles', opts, draws: 0, paused: false, destroyed: false, pausedCalls: [] };
    v.draw = vi.fn(() => {
      if (v.paused || v.destroyed) return false;
      v.draws += 1;
      return true;
    });
    v.setPaused = vi.fn((on) => {
      v.paused = !!on;
      v.pausedCalls.push(!!on);
    });
    v.destroy = vi.fn(() => (v.destroyed = true));
    views.push(v);
    return v;
  }),
}));

import { Lamp, forgetMissingBloop, bubbleFrame, panZoom, shapeFit } from '../src/scenes/Lamp.js';
import * as C from '../src/config.js';

const GLASS = JSON.parse(readFileSync(new URL('../public/assets/lamp/glass.json', import.meta.url)));

// ---- fakes -----------------------------------------------------------------

/** A game object: setX(...) stores its value and returns itself. loose: any other call chains too (Graphics). */
function fakeGO(props = {}, { loose = false } = {}) {
  const o = {
    x: 0, y: 0, scaleX: 1, scaleY: 1, alpha: 1, visible: true, active: true, width: 10, height: 10,
    ...props,
    setPosition(x, y = x) { o.x = x; o.y = y; return o; },
    setScale(x, y = x) { o.scaleX = x; o.scaleY = y; return o; },
    setAlpha(a) { o.alpha = a; return o; },
    setVisible(v) { o.visible = v; return o; },
    setDepth(d) { o.depth = d; return o; },
    setOrigin(x, y = x) { o.originX = x; o.originY = y; return o; },
    setText(t) { o.text = t; return o; },
    destroy() { o.active = false; },
  };
  const proxy = new Proxy(o, {
    get(t, p) {
      if (p in t) return t[p];
      if (typeof p === 'string' && (loose || p.startsWith('set'))) return () => proxy;
      return undefined;
    },
  });
  for (const [k, v] of Object.entries(o)) if (typeof v === 'function' && k.startsWith('set')) o[k] = (...a) => (v(...a), proxy);
  return proxy;
}

function fakeEvents() {
  const map = new Map();
  return {
    on(e, fn, ctx) { (map.get(e) || map.set(e, []).get(e)).push({ fn, ctx }); },
    once(e, fn, ctx) { this.on(e, fn, ctx); },
    off(e, fn) { map.set(e, fn ? (map.get(e) || []).filter((l) => l.fn !== fn) : []); },
    emit(e, ...a) { for (const l of [...(map.get(e) || [])]) l.fn.apply(l.ctx, a); },
    count(e) { return (map.get(e) || []).length; },
  };
}

const SIZES = { a: { w: 400, h: 500 }, b: { w: 600, h: 400 }, 'lamp-metal': { w: GLASS.width, h: GLASS.height } };

const ROSTER = [
  { id: 'tek', name: 'Tek', photos: [{ key: 'a', nose: { x: 0.5, y: 0.6, r: 0.06 } }] },
  { id: 'snorri', name: 'Snorri', photos: [{ key: 'b', nose: { x: 0.3, y: 0.4, r: 0.05 } }] },
];

/** A fresh "game": textures and caches outlive a scene visit, like Phaser's. */
function fakeGame({ art = true, bloop = false } = {}) {
  const tex = new Set(['a', 'b', 'bg-moon']);
  const json = new Map();
  const audio = new Set();
  if (art) {
    ['lamp-metal', 'lamp-glass', 'lamp-reflections'].forEach((k) => tex.add(k));
    json.set('lamp-glass-data', GLASS);
  }
  if (bloop) audio.add('bloop');
  return { tex, json, audio, binary: new Map(), events: fakeEvents() };
}

function makeLamp({ game = fakeGame(), selection = 'tek', hudOver = false, roster = ROSTER, LampClass = Lamp } = {}) {
  const zones = [];
  const texts = [];
  const images = [];
  const loadListeners = fakeEvents();
  const s = new LampClass();
  Object.assign(s, {
    sys: { settings: { key: 'Lamp' }, isActive: () => false }, // false while create() runs
    add: {
      container: (x, y) => fakeGO({ x, y, add: () => {} }),
      rectangle: (x, y, w, h, color, alpha) => fakeGO({ x, y, w, h, color, alpha, kind: 'rect' }),
      circle: (x, y, r, color) => fakeGO({ x, y, r, color, kind: 'circle' }),
      zone: (x, y, w, h) => {
        const ev = fakeEvents();
        const z = fakeGO({ x, y, w, h, on: ev.on.bind(ev), emit: ev.emit.bind(ev), getBounds: () => ({ contains: (px, py) => Math.abs(px - x) <= w / 2 && Math.abs(py - y) <= h / 2 }) });
        zones.push(z);
        return z;
      },
      tileSprite: () => fakeGO(),
      graphics: () => fakeGO({}, { loose: true }),
      text: (x, y, t) => { const g = fakeGO({ x, y, text: t }); texts.push(g); return g; },
      image: (x, y, key) => {
        const sz = SIZES[key] ?? { w: 100, h: 100 };
        const img = fakeGO({ x, y, key, width: sz.w, height: sz.h });
        images.push(img);
        return img;
      },
    },
    textures: {
      exists: (k) => game.tex.has(k),
      get: (k) => ({ getSourceImage: () => ({ width: SIZES[k]?.w ?? 100, height: SIZES[k]?.h ?? 100 }) }),
      addCanvas: vi.fn((k) => game.tex.add(k)),
    },
    cache: {
      json: { exists: (k) => game.json.has(k), get: (k) => game.json.get(k) },
      audio: { exists: (k) => game.audio.has(k) },
      binary: { get: (k) => game.binary.get(k), remove: (k) => game.binary.delete(k) },
    },
    load: {
      setPath: vi.fn(), image: vi.fn(), json: vi.fn(), audio: vi.fn(), binary: vi.fn(), start: vi.fn(),
      on: loadListeners.on.bind(loadListeners), once: loadListeners.once.bind(loadListeners),
      off: loadListeners.off.bind(loadListeners), emit: loadListeners.emit.bind(loadListeners),
      count: loadListeners.count.bind(loadListeners),
    },
    sound: { play: vi.fn(), decodeAudio: vi.fn((k) => game.audio.add(k)) },
    tweens: { pauseAll: vi.fn(), resumeAll: vi.fn(), add: vi.fn() },
    time: { paused: false, delayedCall: vi.fn() },
    registry: { get: (k) => (k === 'roster' ? roster : undefined) },
    scale: { displayScale: { x: 2 } },
    input: fakeEvents(),
    events: fakeEvents(),
    game: { events: game.events, renderer: { type: 2 } },
    scene: { start: vi.fn(), pause: vi.fn(), resume: vi.fn(), get: (k) => (k === 'Hud' ? { isOver: () => hudOver } : null) },
  });
  s.zones = zones;
  s.texts = texts;
  s.images = images;
  s.init({ selection });
  s.create();
  return s;
}

/** Finish the lazy load: the files "arrive" in the game's caches, then 'complete' fires. */
function finishLoad(s, game, { reflections = true, bloop = false } = {}) {
  ['lamp-metal', 'lamp-glass'].forEach((k) => game.tex.add(k));
  if (reflections) game.tex.add('lamp-reflections');
  game.json.set('lamp-glass-data', GLASS);
  if (bloop) game.audio.add('bloop');
  s.load.emit('complete');
}

const tap = (s, x, y) => s.input.emit('pointerdown', { x, y });
const tapZone = (z) => z.emit('pointerup', { x: z.x, y: z.y });

afterEach(() => {
  forgetMissingBloop(); // a module-level session memory: each test starts fresh
  views.length = 0;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Lamp scene', () => {
  it('cached art builds during create', () => {
    const s = makeLamp({ game: fakeGame({ bloop: true }) });
    expect(s.built).toBe(true);
    expect(s.load.start).not.toHaveBeenCalled();
    expect(views).toHaveLength(1);
    // The lamp: centred, its top at 70 game px; the view gets the glass profile.
    const metal = s.images.find((i) => i.key === 'lamp-metal');
    expect(metal.x).toBe((C.GAME_WIDTH - GLASS.width) / 2);
    expect(metal.y).toBe(70);
    expect(views[0].opts).toMatchObject({ x: metal.x, y: 70, width: GLASS.width, height: GLASS.height, profile: GLASS.glass });
    // Depths back to front: dim, (wax), dog, reflections, metal, pause.
    const dim = s.dim;
    const refl = s.images.find((i) => i.key === 'lamp-reflections');
    expect(dim.alpha).toBe(C.LAMP_BG_DIM);
    expect(dim.depth).toBeLessThan(0);
    expect(s.bubble.depth).toBeGreaterThan(0);
    expect(refl.depth).toBeGreaterThan(s.bubble.depth);
    expect(metal.depth).toBeGreaterThan(refl.depth);
    // R7: the dog fits the glass (about 135 px with the real profile), never above LAMP_DOG_D.
    expect(2 * s.blob.r).toBeLessThanOrEqual(C.LAMP_DOG_D);
    expect(2 * s.blob.r).toBeGreaterThan(110);
    expect(2 * s.blob.r).toBeLessThan(150);
  });

  it('the dog bubble texture is made once from the photo (bubbleCanvas)', () => {
    const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) });
    try {
      const game = fakeGame();
      const s = makeLamp({ game });
      expect(s.textures.addCanvas).toHaveBeenCalledTimes(1);
      expect(s.textures.addCanvas.mock.calls[0][0]).toBe('lamp-bubble-a');
      expect(s.bubble.key).toBe('lamp-bubble-a');
      const again = makeLamp({ game });
      expect(again.textures.addCanvas).not.toHaveBeenCalled(); // reused
      expect(again.bubble.key).toBe('lamp-bubble-a');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('without a canvas the bubble falls back to the plain photo', () => {
    const s = makeLamp();
    expect(s.bubble.key).toBe('a');
  });

  it('late art after leaving builds nothing; next visit builds', () => {
    const game = fakeGame({ art: false });
    const s = makeLamp({ game });
    expect(s.built).toBe(false);
    expect(s.load.start).toHaveBeenCalled();
    expect(s.load.image).toHaveBeenCalledWith('lamp-metal', C.LAMP_ART.metal);
    expect(s.load.image).toHaveBeenCalledWith('lamp-glass', C.LAMP_ART.glass);
    expect(s.load.json).toHaveBeenCalledWith('lamp-glass-data', C.LAMP_ART.data);
    tapZone(s.zones[0]); // pause, then Home
    tapZone(s.zones[s.zones.length - 1]);
    expect(s.scene.start).toHaveBeenCalledWith('Start');
    s.events.emit('shutdown');
    expect(s.load.count('complete')).toBe(0); // not left dangling
    finishLoad(s, game); // a late arrival: still must not build
    expect(s.built).toBe(false);
    expect(views).toHaveLength(0);
    const next = makeLamp({ game });
    expect(next.built).toBe(true);
    expect(next.load.image).not.toHaveBeenCalled();
  });

  it('the first visit builds once the art arrives; a missing bloop or reflections is quiet', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const game = fakeGame({ art: false });
    const s = makeLamp({ game });
    s.load.emit('loaderror', { key: 'lamp-bloop-data', src: 'assets/audio/bloop.wav' });
    s.load.emit('loaderror', { key: 'lamp-reflections', src: 'x' });
    finishLoad(s, game, { reflections: false });
    expect(warn).not.toHaveBeenCalled();
    expect(s.built).toBe(true);
    expect(s.images.some((i) => i.key === 'lamp-reflections')).toBe(false);
  });

  it('missing lamp art warns and builds nothing; the pause button still goes Home', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const game = fakeGame({ art: false });
    const s = makeLamp({ game });
    s.load.emit('loaderror', { key: 'lamp-metal', src: 'assets/lamp/lamp.webp' });
    s.load.emit('complete');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(s.built).toBe(false);
    expect(() => s.update(0, 16)).not.toThrow();
    expect(() => tap(s, 360, 600)).not.toThrow();
    tapZone(s.zones[0]);
    tapZone(s.zones[s.zones.length - 1]);
    expect(s.scene.start).toHaveBeenCalledWith('Start');
  });

  it('the bloop is decoded only when the server really has a sound', () => {
    const bytes = (text) => new TextEncoder().encode(text).buffer;
    const game = fakeGame({ art: false });
    const s = makeLamp({ game });
    expect(s.load.binary).toHaveBeenCalledWith('lamp-bloop-data', C.LAMP_ART.bloop);
    game.binary.set('lamp-bloop-data', bytes('RIFF....WAVEfmt '));
    finishLoad(s, game);
    expect(s.sound.decodeAudio).toHaveBeenCalledWith('bloop', expect.any(ArrayBuffer));
    expect(game.binary.has('lamp-bloop-data')).toBe(false); // the raw bytes aren't kept
    // The dev server answers a missing file with the page: not decoded (no audio error logged).
    const dev = fakeGame({ art: false });
    const d = makeLamp({ game: dev });
    dev.binary.set('lamp-bloop-data', bytes('\n<!doctype html><html>'));
    finishLoad(d, dev);
    expect(d.sound.decodeAudio).not.toHaveBeenCalled();
    expect(d.built).toBe(true);
    forgetMissingBloop(); // (the page answer marks it missing for the session: tested below)
    // Art cached, no bloop yet: builds at once and still asks for the bloop.
    const c = makeLamp();
    expect(c.built).toBe(true);
    expect(c.load.binary).toHaveBeenCalled();
    expect(c.load.image).not.toHaveBeenCalled();
    // Everything cached: no download at all.
    const all = makeLamp({ game: fakeGame({ bloop: true }) });
    expect(all.load.start).not.toHaveBeenCalled();
  });

  it('a missing bloop (404) is remembered for the session: later visits do not ask again', () => {
    const game = fakeGame({ art: false });
    const s = makeLamp({ game });
    expect(s.load.binary).toHaveBeenCalledTimes(1);
    s.load.emit('loaderror', { key: 'lamp-bloop-data', src: C.LAMP_ART.bloop });
    finishLoad(s, game);
    s.events.emit('shutdown');
    const next = makeLamp({ game }); // art cached now, bloop known missing: no download at all
    expect(next.built).toBe(true);
    expect(next.load.binary).not.toHaveBeenCalled();
    expect(next.load.start).not.toHaveBeenCalled();
    // A new session (fresh module state) asks again.
    forgetMissingBloop();
    expect(makeLamp({ game }).load.binary).toHaveBeenCalledTimes(1);
  });

  it('a bloop answered with a web page (dev server) is remembered as missing too', () => {
    const game = fakeGame({ art: false });
    const s = makeLamp({ game });
    game.binary.set('lamp-bloop-data', new TextEncoder().encode('<!DOCTYPE html>').buffer);
    finishLoad(s, game);
    expect(s.sound.decodeAudio).not.toHaveBeenCalled();
    const next = makeLamp({ game });
    expect(next.load.binary).not.toHaveBeenCalled();
  });

  it('a real bloop is not marked missing (it is cached and played instead)', () => {
    const game = fakeGame({ art: false });
    const s = makeLamp({ game });
    game.binary.set('lamp-bloop-data', new TextEncoder().encode('RIFF....WAVEfmt ').buffer);
    finishLoad(s, game);
    expect(game.audio.has('bloop')).toBe(true);
    expect(makeLamp({ game }).load.start).not.toHaveBeenCalled();
  });

  it('Random picks one dog for the visit', () => {
    const s = makeLamp({ selection: 'random' });
    const dog = s.dog;
    const key = s.bubble.key;
    for (let i = 0; i < 60 * 60; i++) s.update(0, 1000 / 60);
    expect(s.dog).toBe(dog);
    expect(s.bubble.key).toBe(key);
  });

  it('a missing selected dog falls back to another dog', () => {
    const s = makeLamp({ selection: 'gone' });
    expect(ROSTER).toContain(s.dog);
    expect(s.built).toBe(true);
    const none = makeLamp({ roster: [] });
    expect(none.scene.start).toHaveBeenCalledWith('Start');
  });

  it('a poke on the bubble bloops when the sound is loaded; silent without it', () => {
    const s = makeLamp({ game: fakeGame({ bloop: true }) });
    s.update(0, 16);
    tap(s, s.bubble.x, s.bubble.y);
    expect(s.sound.play).toHaveBeenCalledWith('bloop');
    expect(s.blob.jiggleT).toBeGreaterThan(0);
    const quiet = makeLamp();
    quiet.update(0, 16);
    tap(quiet, quiet.bubble.x, quiet.bubble.y);
    expect(quiet.blob.jiggleT).toBeGreaterThan(0); // still poked
    expect(quiet.sound.play).not.toHaveBeenCalled();
  });

  it('the bubble and rim follow the dog; the rim wobbles, the bubble does not', () => {
    const s = makeLamp();
    for (let i = 0; i < 120; i++) s.update(0, 1000 / 60);
    expect(s.bubble.x).toBeCloseTo(s.lampX + s.blob.x);
    expect(s.bubble.y).toBeCloseTo(70 + s.blob.y);
    expect(s.rim.x).toBeCloseTo(s.bubble.x);
    expect(s.rim.y).toBeCloseTo(s.bubble.y);
    // The 400x500 photo (no canvas in tests) fits inside the bubble.
    expect(s.bubble.scaleX * 500).toBeCloseTo(2 * s.blob.r);
    const base = s.bubble.scaleX;
    tap(s, s.bubble.x, s.bubble.y);
    s.update(0, 100);
    expect(s.rim.scaleX).not.toBe(1);
    expect(s.bubble.scaleX).toBe(base);
  });

  it('a tap off the bubble does nothing', () => {
    const s = makeLamp({ game: fakeGame({ bloop: true }) });
    s.update(0, 16);
    const before = { x: s.blob.x, y: s.blob.y };
    tap(s, s.bubble.x + 2 * s.blob.r + 10, s.bubble.y);
    tap(s, 10, 1270);
    expect(s.sound.play).not.toHaveBeenCalled();
    expect(s.blob.jiggleT).toBe(0);
    expect(s.blob.vx).toBe(0);
    expect(s.blob).toMatchObject(before);
  });

  it('taps on the Hud mute button are ignored', () => {
    const s = makeLamp({ game: fakeGame({ bloop: true }), hudOver: true });
    s.update(0, 16);
    tap(s, s.bubble.x, s.bubble.y);
    expect(s.sound.play).not.toHaveBeenCalled();
    expect(s.blob.jiggleT).toBe(0);
  });

  it('pause freezes the wax and the dog; Keep playing resumes; Home goes to Start', () => {
    const s = makeLamp({ game: fakeGame({ bloop: true }) });
    const view = views[0];
    s.update(0, 16);
    tapZone(s.zones[0]); // the pause sticker
    expect(s.userPaused).toBe(true);
    expect(view.setPaused).toHaveBeenLastCalledWith(true);
    const at = { x: s.blob.x, y: s.blob.y, t: s.blob.timeMs };
    const draws = view.draw.mock.calls.length;
    s.update(0, 1000);
    expect(s.blob).toMatchObject({ x: at.x, y: at.y, timeMs: at.t });
    expect(view.draw.mock.calls.length).toBe(draws);
    tap(s, s.bubble.x, s.bubble.y); // under the menu: no poke
    expect(s.sound.play).not.toHaveBeenCalled();
    // Keep playing (the menu adds Keep playing, then Home)
    const keep = s.zones[s.zones.length - 2];
    tapZone(keep);
    expect(s.userPaused).toBe(false);
    expect(s.pauseMenu).toBeNull();
    expect(view.setPaused).toHaveBeenLastCalledWith(false);
    s.update(0, 100);
    expect(s.blob.timeMs).toBeGreaterThan(at.t);
    // Pause again, then Home.
    tapZone(s.zones[0]);
    tapZone(s.zones[s.zones.length - 1]);
    expect(s.leaving).toBe(true);
    expect(s.scene.start).toHaveBeenCalledWith('Start');
  });

  it('hidden pauses, visible resumes, shutdown removes listeners', () => {
    const game = fakeGame();
    const s = makeLamp({ game });
    const view = views[0];
    game.events.emit('hidden');
    expect(s.pausedByHide).toBe(true);
    expect(s.scene.pause).toHaveBeenCalled();
    expect(view.setPaused).toHaveBeenLastCalledWith(true);
    const t = s.blob.timeMs;
    s.update(0, 100);
    expect(s.blob.timeMs).toBe(t);
    game.events.emit('visible');
    expect(s.pausedByHide).toBe(false);
    expect(s.scene.resume).toHaveBeenCalled();
    expect(view.setPaused).toHaveBeenLastCalledWith(false);
    // Hidden while the pause menu is open: visible keeps the wax paused.
    tapZone(s.zones[0]);
    game.events.emit('hidden');
    game.events.emit('visible');
    expect(view.setPaused).toHaveBeenLastCalledWith(true);
    expect(s.userPaused).toBe(true);
    s.events.emit('shutdown');
    expect(s.closed).toBe(true);
    expect(game.events.count('hidden')).toBe(0);
    expect(game.events.count('visible')).toBe(0);
    expect(s.input.count('pointerdown')).toBe(0);
    expect(view.destroy).toHaveBeenCalledTimes(1);
  });

  it('opens warm (LAMP_WARM_START, the default): the wax is already moving', () => {
    const s = makeLamp();
    expect(C.LAMP_WARM_START).toBe(true);
    expect(s.wax.timeMs).toBeGreaterThan(0);
    expect(s.wax.blobs.some((b) => b.phase !== 'rest')).toBe(true);
  });

  it('LAMP_WARM_START false: the cold start, every blob resting in the base', async () => {
    vi.resetModules();
    vi.doMock('../src/config.js', async (orig) => ({ ...(await orig()), LAMP_WARM_START: false }));
    try {
      const { Lamp: ColdLamp } = await import('../src/scenes/Lamp.js');
      const s = makeLamp({ LampClass: ColdLamp });
      expect(s.built).toBe(true);
      expect(s.wax.timeMs).toBe(0);
      expect(s.wax.blobs.every((b) => b.phase === 'rest')).toBe(true);
    } finally {
      vi.doUnmock('../src/config.js');
      vi.resetModules();
    }
  });

  it('no BoopFx, score or results', () => {
    const s = makeLamp({ game: fakeGame({ bloop: true }) });
    for (let i = 0; i < 10; i++) {
      s.update(0, 16);
      tap(s, s.bubble.x, s.bubble.y);
      tap(s, 5, 1200);
    }
    tapZone(s.zones[0]);
    tapZone(s.zones[s.zones.length - 1]);
    expect(s.scene.start.mock.calls.some(([k]) => k === 'Results')).toBe(false);
    expect(s.texts.some((t) => /boop/i.test(t.text ?? ''))).toBe(false);
    expect(s.round).toBeUndefined();
    expect(s.fx).toBeUndefined();
  });
});

// Amanda, Dec 9: show the dog's whole picture in the bubble (Snorri's ears were cut off by the
// square around the nose), and give the dog a pinkish cast as if it's in the lamp.
describe('Lamp dog bubble (Amanda, Dec 9)', () => {
  it("bubbleFrame 'square': the whole picture fits the bubble's square edge to edge, centred", () => {
    expect(bubbleFrame(400, 500, 'square')).toEqual({ side: 500, dx: 50, dy: 0 });
    expect(bubbleFrame(600, 300, 'square')).toEqual({ side: 600, dx: 0, dy: 150 });
  });
  it("bubbleFrame 'circle': the whole picture fits inside the circle (its corners too)", () => {
    const f = bubbleFrame(400, 300, 'circle');
    expect(f.side).toBeCloseTo(500); // the picture's diagonal
    expect(f.dx).toBeCloseTo(50);
    expect(f.dy).toBeCloseTo(100);
  });
  it('a pink layer over the bubble, at LAMP_DOG_TINT, follows the dog under the rim', () => {
    const s = makeLamp();
    expect(s.tint).toBeTruthy();
    expect(s.tint.alpha).toBeCloseTo(C.LAMP_DOG_TINT);
    expect(s.tint.depth).toBeGreaterThan(s.bubble.depth);
    expect(s.tint.depth).toBeLessThan(s.rim.depth);
    s.update(0, 1000);
    expect(s.tint.x).toBeCloseTo(s.bubble.x);
    expect(s.tint.y).toBeCloseTo(s.bubble.y);
  });
});

// Amanda, Dec 9: the lamp hid the moon. The moon photo is zoomed so its moon sits beside the lamp.
describe('panZoom: the moon beside the lamp', () => {
  it('puts the photo point `focus` at screen point `to`', () => {
    const v = panZoom({ w: 720, h: 1280, zoom: 1.4, focus: { x: 258, y: 540 }, to: { x: 115, y: 330 } });
    expect(v.scale).toBe(1.4);
    expect(v.x + 258 * 1.4).toBeCloseTo(115);
    expect(v.y + 540 * 1.4).toBeCloseTo(330);
  });
  it('never leaves a gap: the photo still covers the whole screen', () => {
    for (const to of [{ x: -500, y: -500 }, { x: 2000, y: 3000 }, { x: 115, y: 330 }]) {
      const v = panZoom({ w: 720, h: 1280, zoom: 1.4, focus: { x: 258, y: 540 }, to });
      expect(v.x).toBeLessThanOrEqual(0);
      expect(v.y).toBeLessThanOrEqual(0);
      expect(v.x + 720 * 1.4).toBeGreaterThanOrEqual(720);
      expect(v.y + 1280 * 1.4).toBeGreaterThanOrEqual(1280);
    }
  });
});

// Amanda, Dec 9: fit the dog's actual shape in the bubble; the photo's transparent parts may fall
// outside the circle (bigger dogs, nothing cut off).
describe('shapeFit: the dog itself fits the circle', () => {
  const alphaMap = (w, h, on) => {
    const a = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) a[y * w + x] = 255;
    return a;
  };
  it('every opaque pixel lies inside the circle', () => {
    const w = 40, h = 30;
    const a = alphaMap(w, h, (x, y) => x >= 5 && x < 25 && y >= 10 && y < 28);
    const f = shapeFit(a, w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!a[y * w + x]) continue;
      for (const [cx, cy] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]) {
        expect(Math.hypot(cx - f.cx, cy - f.cy)).toBeLessThanOrEqual(f.radius + 1e-9);
      }
    }
  });
  it('ignores the transparent margins: a small dog in a big photo gets a small circle', () => {
    const a = alphaMap(100, 100, (x, y) => x >= 40 && x < 60 && y >= 40 && y < 60);
    const f = shapeFit(a, 100, 100);
    expect(f.cx).toBeCloseTo(50);
    expect(f.cy).toBeCloseTo(50);
    expect(f.radius).toBeLessThan(16); // ~ half the 20 px square's diagonal, not the photo's
  });
  it('returns null for a fully transparent picture', () => {
    expect(shapeFit(new Uint8Array(16), 4, 4)).toBeNull();
  });
  it('with coverage < 1, the circle holds about that share of the dog and is smaller', () => {
    const w = 60, h = 60;
    // a body with one long thin "tail" sticking out to the right
    const a = new Uint8Array(w * h);
    for (let y = 20; y < 40; y++) for (let x = 10; x < 30; x++) a[y * w + x] = 255;
    for (let x = 30; x < 58; x++) a[30 * w + x] = 255;
    const all = shapeFit(a, w, h);
    const most = shapeFit(a, w, h, { coverage: 0.92 });
    expect(most.radius).toBeLessThan(all.radius * 0.8);
    let inside = 0, total = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!a[y * w + x]) continue;
      total++;
      if (Math.hypot(x + 0.5 - most.cx, y + 0.5 - most.cy) <= most.radius) inside++;
    }
    expect(inside / total).toBeGreaterThanOrEqual(0.92);
  });
});

// Amanda, Dec 9: the glow should hug the glass (light through the glass), not sit on the base.
describe('Lamp glass glow', () => {
  it('a glow hugging the glass sits behind the wax and above the dim, at LAMP_GLOW_ALPHA', () => {
    const s = makeLamp();
    expect(s.halo).toBeFalsy();
    if (!s.glow) return; // no 2D canvas in this fake: the glow is simply skipped
    expect(s.glow.alpha).toBeCloseTo(C.LAMP_GLOW_ALPHA[C.LAMP_GLOW_LEVEL]);
    expect(s.glow.depth).toBeLessThan(0);
    expect(s.glow.depth).toBeGreaterThan(-90);
  });
});
