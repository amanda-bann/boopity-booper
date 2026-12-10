// Runtime sanity checks: BoopFx and the Sprint scene driven against a small fake of the
// Phaser scene APIs they use. Phaser itself is mocked (it needs a browser).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Scene: class {
      constructor(key) {
        this.sys = { settings: { key } };
      }
    },
  },
}));

import { BoopFx, FX_TEXTURE } from '../src/fx/BoopFx.js';
import { Sprint } from '../src/scenes/Sprint.js';
import { noseCentre } from '../src/logic/hitbox.js';
import * as C from '../src/config.js';

// ---- fakes -----------------------------------------------------------------

/** A game object: every setX(...) stores its value and returns itself. */
function fakeGO(props = {}) {
  const data = {};
  const o = {
    x: 0, y: 0, scaleX: 1, scaleY: 1, angle: 0, rotation: 0, alpha: 1, visible: true, active: true,
    originX: 0.5, originY: 0.5, width: 10, height: 10, text: '',
    ...props,
    setPosition(x, y = x) { o.x = x; o.y = y; return o; },
    setX(x) { o.x = x; return o; },
    setScale(x, y = x) { o.scaleX = x; o.scaleY = y; return o; },
    setAngle(a) { o.angle = a; o.rotation = (a * Math.PI) / 180; return o; },
    setAlpha(a) { o.alpha = a; return o; },
    setVisible(v) { o.visible = v; return o; },
    setDepth(d) { o.depth = d; return o; },
    setText(t) { o.text = t; return o; },
    setData(k, v) { data[k] = v; return o; },
    getData(k) { return data[k]; },
    destroy() { o.active = false; },
  };
  const proxy = new Proxy(o, {
    get(t, p) {
      if (p in t) return t[p];
      if (typeof p === 'string' && p.startsWith('set')) return () => proxy;
      return undefined;
    },
  });
  // Explicit setters return the proxy too, so unknown setters can follow them in a chain.
  for (const [k, v] of Object.entries(o)) if (typeof v === 'function' && k.startsWith('set')) o[k] = (...a) => (v(...a), proxy);
  return proxy;
}

function fakeTweens() {
  const list = [];
  const make = (cfg) => {
    const tw = { cfg, stopped: false, done: false, value: cfg.from ?? 0, stop: vi.fn(() => (tw.stopped = true)), getValue: () => tw.value };
    list.push(tw);
    return tw;
  };
  return {
    list,
    add: vi.fn((cfg) => make(cfg)),
    addCounter: vi.fn((cfg) => make(cfg)),
    /** Run every live tween to its end (one level; repeat for chained tweens). */
    paused: false,
    pauseAll() { this.paused = true; },
    resumeAll() { this.paused = false; },
    finishAll() {
      for (const tw of list.splice(0)) {
        if (tw.stopped || tw.done) continue;
        tw.done = true;
        const targets = tw.cfg.targets ? [].concat(tw.cfg.targets) : [];
        for (const t of targets) {
          for (const [k, v] of Object.entries(tw.cfg)) {
            if (['targets', 'duration', 'ease', 'easeParams', 'onUpdate', 'onComplete', 'delay'].includes(k)) continue;
            const end = typeof v === 'object' ? v.to : v;
            if (k === 'scale') t.setScale ? t.setScale(end) : (t.scaleX = t.scaleY = end);
            else t[k] = end;
          }
        }
        tw.value = tw.cfg.to ?? tw.value;
        tw.cfg.onUpdate?.(tw);
        tw.cfg.onComplete?.(tw);
      }
    },
  };
}

function fakeEvents() {
  const map = new Map();
  return {
    on(e, fn, ctx) { (map.get(e) || map.set(e, []).get(e)).push({ fn, ctx }); },
    once(e, fn, ctx) { this.on(e, fn, ctx); },
    off(e, fn) { map.set(e, (map.get(e) || []).filter((l) => l.fn !== fn)); },
    emit(e, ...a) { for (const l of [...(map.get(e) || [])]) l.fn.apply(l.ctx, a); },
    count(e) { return (map.get(e) || []).length; },
  };
}

const TEX = { a: { w: 400, h: 500 }, b: { w: 600, h: 400 } };

function fakeSceneParts({ hudOver = false, roster, audio = ['boop', 'sneeze'] } = {}) {
  const emitters = [];
  const texts = [];
  const delayed = [];
  const zones = [];
  return {
    emitters,
    texts,
    delayed,
    zones,
    add: {
      container: (x, y) => fakeGO({ x, y, add: () => {} }),
      rectangle: (x, y) => fakeGO({ x, y }),
      zone: (x, y, w, h) => {
        const ev = fakeEvents();
        const z = fakeGO({ x, y, w, h, on: ev.on.bind(ev), emit: ev.emit.bind(ev), getBounds: () => ({ contains: (px, py) => Math.abs(px - x) <= w / 2 && Math.abs(py - y) <= h / 2 }) });
        zones.push(z);
        return z;
      },
      tileSprite: () => fakeGO(),
      graphics: () => { const g = new Proxy({}, { get: () => () => g }); return g; },
      text: (x, y, t) => { const g = fakeGO({ x, y, text: t }); texts.push(g); return g; },
      circle: (x, y) => fakeGO({ x, y }),
      image: (x, y, key) => {
        const img = fakeGO({ x, y, width: TEX[key].w, height: TEX[key].h, key });
        img.setTexture = (k) => { img.key = k; img.width = TEX[k].w; img.height = TEX[k].h; return img; };
        return img;
      },
      particles: () => { const e = fakeGO({ explode: vi.fn() }); emitters.push(e); return e; },
    },
    textures: {
      made: {},
      exists(k) { return !!this.made[k]; },
      createCanvas(k) {
        const ctx = new Proxy({}, { get: () => () => {} });
        const frames = [];
        this.made[k] = { frames };
        return { getContext: () => ctx, add: (name) => frames.push(name), refresh: () => {} };
      },
    },
    tweens: fakeTweens(),
    time: { paused: false, delayedCall: (ms, fn) => { const t = { ms, fn, remove: vi.fn() }; delayed.push(t); return t; } },
    cache: { audio: { exists: (k) => audio.includes(k) } },
    sound: { play: vi.fn(), add: vi.fn(() => ({ play: vi.fn(), stop: vi.fn(), destroy: vi.fn(), pause: vi.fn(), resume: vi.fn(), setRate: vi.fn() })) },
    registry: { get: (k) => (k === 'roster' ? roster : undefined) },
    scale: { displayScale: { x: 2 } },
    input: fakeEvents(),
    events: fakeEvents(),
    game: { events: fakeEvents() },
    scene: { start: vi.fn(), pause: vi.fn(), resume: vi.fn(), get: (k) => (k === 'Hud' ? { isOver: () => hudOver } : null) },
  };
}

// ---- BoopFx ----------------------------------------------------------------

describe('BoopFx', () => {
  let scene, fx, sprite;
  beforeEach(() => {
    scene = fakeSceneParts();
    fx = new BoopFx(scene, { reducedMotion: false, rng: () => 0.9 });
    sprite = fakeGO({ scaleX: 0.5, scaleY: 0.5 });
    BoopFx.setBaseScale(sprite, 0.5);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('makes the fx texture with heart and sparkle frames once', () => {
    expect(scene.textures.made[FX_TEXTURE].frames).toEqual(['heart', 'sparkle']);
    new BoopFx(scene, { reducedMotion: false });
    expect(scene.textures.made[FX_TEXTURE].frames).toEqual(['heart', 'sparkle']);
  });

  it('a boop squishes, bursts, pops a word, plays a detuned sound and buzzes', () => {
    const vibrate = vi.fn();
    vi.stubGlobal('navigator', { vibrate });
    const res = fx.play(sprite, { x: 100, y: 200 }, 1);
    expect(res.hitStopMs).toBe(C.HIT_STOP_MS);
    const [burst] = scene.emitters;
    expect(burst.explode).toHaveBeenCalledWith(C.BURST_BASE, 100, 200);
    const word = scene.texts.find((t) => t.visible);
    expect(word.text).toBe('boop!');
    expect(scene.sound.play).toHaveBeenCalledTimes(1);
    const [key, cfg] = scene.sound.play.mock.calls[0];
    expect(key).toBe('boop');
    expect(Math.abs(cfg.detune)).toBeLessThanOrEqual(134);
    expect(vibrate).toHaveBeenCalledWith(C.HAPTIC_MS);
    // Squash in, then spring back to the resting pose.
    scene.tweens.finishAll();
    expect(sprite.scaleX).toBeCloseTo(0.5 * (1 + C.SQUASH));
    expect(sprite.scaleY).toBeCloseTo(0.5 * (1 - C.SQUASH));
    expect(Math.abs(sprite.angle)).toBeGreaterThan(0);
    expect(Math.abs(sprite.angle)).toBeLessThanOrEqual(C.TILT_DEG);
    scene.tweens.finishAll();
    expect(sprite.scaleX).toBeCloseTo(0.5);
    expect(sprite.scaleY).toBeCloseTo(0.5);
    expect(sprite.angle).toBeCloseTo(0);
  });

  it('streak 5: biggest burst and highest pitch', () => {
    fx.play(sprite, { x: 0, y: 0 }, 5);
    expect(scene.emitters[0].explode).toHaveBeenCalledWith(C.BURST_BASE + 4 * C.BURST_PER_STREAK, 0, 0);
    expect(scene.sound.play.mock.calls[0][1].detune).toBeGreaterThan(4 * C.STREAK_PITCH_CENTS - 134);
  });

  it('rapid boops stop the running tweens and each get their own pop and burst', () => {
    fx.play(sprite, { x: 1, y: 1 }, 1);
    const first = [...scene.tweens.list];
    fx.play(sprite, { x: 2, y: 2 }, 2);
    const squishTween = first.find((t) => t.cfg.sx !== undefined);
    expect(squishTween.stop).toHaveBeenCalled();
    expect(scene.emitters[0].explode).toHaveBeenCalledTimes(2);
    expect(scene.texts.filter((t) => t.visible && t.text === 'boop!').length).toBe(2);
    expect(scene.sound.play).toHaveBeenCalledTimes(2);
  });

  it('the word pool is reused, never grows', () => {
    const before = scene.texts.length;
    for (let i = 0; i < 20; i++) fx.play(sprite, { x: i, y: i }, 1);
    expect(scene.texts.length).toBe(before);
    expect(before).toBe(C.WORD_POOL_SIZE + 1); // the pool plus the one big "achoo!"
  });

  it('sneeze: big centred achoo!, sneeze sound, a shake, no tilt, a long pause and a bigger burst', () => {
    const res = fx.play(sprite, { x: 5, y: 5 }, 1, { sneeze: true });
    expect(res.hitStopMs).toBe(C.SNEEZE_PAUSE_MS);
    expect(C.SNEEZE_PAUSE_MS).toBeGreaterThan(C.HIT_STOP_MS);
    const achoo = scene.texts.find((t) => t.visible && t.text === 'achoo!');
    expect(achoo).toBeTruthy();
    expect(achoo.x).toBe(C.GAME_WIDTH / 2); // centred, not under the finger at (5, 5)
    expect(achoo.y).toBe(C.GAME_HEIGHT * C.SNEEZE_WORD_Y);
    expect(scene.texts.some((t) => t.visible && t.text === 'boop!')).toBe(false);
    expect(scene.tweens.list.some((t) => t.cfg.targets === achoo && t.cfg.angle)).toBe(true); // the word shakes
    expect(scene.emitters[0].explode).toHaveBeenCalledWith(Math.round(C.BURST_BASE * C.SNEEZE_BURST_MULT), 5, 5);
    expect(scene.sound.play.mock.calls[0][0]).toBe('sneeze');
    const shake = scene.tweens.list.find((t) => t.cfg.shakeT === 1);
    expect(shake).toBeTruthy();
    const squish = scene.tweens.list.find((t) => t.cfg.sx !== undefined);
    expect(squish.cfg.tilt).toBe(0);
    scene.tweens.finishAll();
    expect(achoo.visible).toBe(false);
    expect(achoo.angle).toBe(0);
  });

  it('reduced motion: squish and word stay; no tilt, shake or hit-stop; small burst', () => {
    const s2 = fakeSceneParts();
    const calm = new BoopFx(s2, { reducedMotion: true, rng: () => 0.9 });
    const res = calm.play(sprite, { x: 0, y: 0 }, 5, { sneeze: true });
    expect(res.hitStopMs).toBe(0);
    expect(s2.emitters[0].explode).toHaveBeenCalledWith(C.BURST_REDUCED_MOTION, 0, 0);
    expect(s2.tweens.list.find((t) => t.cfg.shakeT === 1)).toBeUndefined();
    const squish = s2.tweens.list.find((t) => t.cfg.sx !== undefined);
    expect(squish.cfg.sx).toBeCloseTo(1 + C.SQUASH);
    expect(squish.cfg.tilt).toBe(0);
    const achoo = s2.texts.find((t) => t.visible && t.text === 'achoo!');
    expect(achoo).toBeTruthy(); // the big word still shows, without the shake
    expect(s2.tweens.list.some((t) => t.cfg.targets === achoo && t.cfg.angle)).toBe(false);
    expect(s2.sound.play).toHaveBeenCalled();
  });

  it('no Vibration API, a throwing vibrate, or missing audio never throws', () => {
    vi.stubGlobal('navigator', {});
    expect(() => fx.play(sprite, { x: 0, y: 0 }, 1)).not.toThrow();
    vi.stubGlobal('navigator', { vibrate: () => { throw new Error('nope'); } });
    expect(() => fx.play(sprite, { x: 0, y: 0 }, 1)).not.toThrow();
    const silent = fakeSceneParts({ audio: [] });
    new BoopFx(silent, { reducedMotion: false }).play(sprite, { x: 0, y: 0 }, 1);
    expect(silent.sound.play).not.toHaveBeenCalled();
  });

  it('miss: a ring and a puff at the tap point, no sound', () => {
    fx.miss({ x: 300, y: 400 });
    expect(scene.emitters[1].explode).toHaveBeenCalledWith(C.MISS_PUFF_COUNT, 300, 400);
    expect(scene.tweens.list.some((t) => t.cfg.duration === C.MISS_RING_MS)).toBe(true);
    expect(scene.sound.play).not.toHaveBeenCalled();
  });
});

// ---- Sprint scene ------------------------------------------------------------

const ROSTER = [
  {
    id: 'tek',
    name: 'Tek',
    photos: [
      { key: 'a', nose: { x: 0.5, y: 0.6, r: 0.06 } },
      { key: 'b', nose: { x: 0.3, y: 0.4, r: 0.05 } },
    ],
  },
];

function makeSprint(opts = {}) {
  const parts = fakeSceneParts({ roster: ROSTER, ...opts });
  const s = new Sprint();
  Object.assign(s, parts);
  s.init({ selection: 'tek' });
  s.create();
  return s;
}

const fullyVisible = (s) => {
  const hw = (s.sprite.width * s.sprite.scaleX) / 2;
  const hh = (s.sprite.height * s.sprite.scaleY) / 2;
  return (
    s.sprite.x - hw >= C.PLAY_INSET - 1e-6 &&
    s.sprite.x + hw <= C.GAME_WIDTH - C.PLAY_INSET + 1e-6 &&
    s.sprite.y - hh >= C.HUD_HEIGHT + C.PLAY_INSET - 1e-6 &&
    s.sprite.y + hh <= C.GAME_HEIGHT - C.PLAY_INSET + 1e-6
  );
};
const tapNose = (s) => {
  const c = noseCentre(s.sprite, s.photo.nose);
  s.input.emit('pointerdown', { x: c.x, y: c.y });
};

describe('Sprint scene', () => {
  afterEach(() => vi.restoreAllMocks());

  it('a trackpad click just off a small nose boops; the same finger tap misses', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99); // no sneeze, no swap
    for (const [wasTouch, scored] of [[false, 1], [true, 0]]) {
      // Drawn noses tiny, so the touch / mouse CSS px minimums decide.
      const tiny = ROSTER.map((d) => ({ ...d, photos: d.photos.map((p) => ({ ...p, nose: { ...p.nose, r: 0.001 } })) }));
      const s = makeSprint({ roster: tiny });
      const c = noseCentre(s.sprite, s.photo.nose);
      // Halfway between the touch radius and the mouse radius: outside one, inside the other.
      expect(C.MIN_HITBOX_MOUSE_PX).toBeGreaterThan(C.MIN_HITBOX_PX + 8);
      const off = ((C.MIN_HITBOX_PX + C.MIN_HITBOX_MOUSE_PX) / 4) * s.scale.displayScale.x;
      s.input.emit('pointerdown', { x: c.x + off, y: c.y, wasTouch });
      expect(s.round.score).toBe(scored);
    }
  });

  it('goes back to Start when there is no dog', () => {
    const parts = fakeSceneParts({ roster: [] });
    const s = Object.assign(new Sprint(), parts);
    s.init({ selection: 'tek' });
    s.create();
    expect(parts.scene.start).toHaveBeenCalledWith('Start');
  });

  it('starts at 30 with score 0, dog fitted and fully visible below the HUD', () => {
    const s = makeSprint();
    expect(s.timeText.text).toContain('30');
    expect(s.scoreText.text).toContain('0');
    expect(s.sprite.width * s.sprite.scaleX).toBeLessThanOrEqual(C.DOG_MAX_W + 1e-6);
    expect(s.sprite.height * s.sprite.scaleY).toBeLessThanOrEqual(C.DOG_MAX_H + 1e-6);
    expect(fullyVisible(s)).toBe(true);
  });

  it('the dog keeps moving and stays fully visible for a whole round', () => {
    const s = makeSprint();
    const x0 = s.sprite.x;
    for (let i = 0; i < 29 * 60; i++) {
      s.update(0, 1000 / 60);
      expect(fullyVisible(s)).toBe(true);
    }
    expect(s.sprite.x).not.toBe(x0);
  });

  it('a nose tap scores 1 and plays the fx; a miss does not score', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99); // no sneeze, no swap
    const s = makeSprint();
    tapNose(s);
    expect(s.round.score).toBe(1);
    expect(s.scoreText.text).toContain('1');
    expect(s.freezeMs).toBe(C.HIT_STOP_MS);
    s.input.emit('pointerdown', { x: 5, y: C.GAME_HEIGHT - 5 });
    expect(s.round.score).toBe(1);
    expect(s.round.streak.count).toBe(0);
    expect(s.round.ended).toBe(false);
  });

  it('hit-stop freezes movement but not the timer', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    const s = makeSprint();
    tapNose(s);
    const x = s.sprite.x;
    s.update(0, 30);
    expect(s.sprite.x).toBe(x);
    expect(s.round.elapsed).toBeCloseTo(0.03);
  });

  it('taps on the Hud mute button are ignored', () => {
    const s = makeSprint({ hudOver: true });
    tapNose(s);
    s.input.emit('pointerdown', { x: 5, y: 1270 });
    expect(s.round.score).toBe(0);
    expect(s.round.streak.count).toBe(0);
  });

  it('slow frames still end the round on time (timer uses the real delta)', () => {
    const s = makeSprint();
    for (let i = 0; i < 300; i++) s.update(0, 100); // 10 fps for 30 s
    expect(s.round.ended).toBe(true);
  });

  it('ends at 0, ignores later taps, and hands the score to Results once', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    const s = makeSprint();
    tapNose(s);
    tapNose(s);
    for (let i = 0; i < 200; i++) s.update(0, 200);
    expect(s.scene.start).toHaveBeenCalledTimes(1);
    expect(s.scene.start).toHaveBeenCalledWith('Results', { dogName: 'Tek', score: 2, selection: 'tek' });
    tapNose(s);
    expect(s.round.score).toBe(2);
  });

  // Pause (Amanda, Dec 6): zones[0] is the pause sticker; the pause screen adds Keep playing, then Home.
  const tapZone = (z) => z.emit('pointerup', { x: z.x, y: z.y });

  it('tapping the pause sticker is not a miss, and pauses the round', () => {
    const s = makeSprint();
    const miss = vi.spyOn(s.round, 'miss');
    const pause = s.zones[0];
    s.input.emit('pointerdown', { x: pause.x, y: pause.y });
    expect(miss).not.toHaveBeenCalled();
    tapZone(pause);
    expect(s.userPaused).toBe(true);
    expect(s.tweens.paused).toBe(true);
    expect(s.time.paused).toBe(true);
  });

  it('while paused the timer and the dog stand still and taps do nothing; Keep playing carries on', () => {
    const s = makeSprint();
    s.update(0, 1000);
    tapZone(s.zones[0]);
    const elapsed = s.round.elapsed;
    const { x, y } = s.sprite;
    for (let i = 0; i < 50; i++) s.update(0, 200);
    tapNose(s);
    expect(s.round.elapsed).toBe(elapsed);
    expect([s.sprite.x, s.sprite.y]).toEqual([x, y]);
    expect(s.round.score).toBe(0);
    tapZone(s.zones[1]); // Keep playing
    expect(s.userPaused).toBe(false);
    expect(s.tweens.paused).toBe(false);
    s.update(0, 1000);
    expect(s.round.elapsed).toBeGreaterThan(elapsed);
    tapNose(s);
    expect(s.round.score).toBe(1);
  });

  it('the pause screen buttons are tappable: their zones sit above the dim layer', () => {
    // Regression (Amanda, Dec 6): the dim layer swallowed every tap, so Keep playing and Home did nothing.
    const s = makeSprint();
    tapZone(s.zones[0]);
    const dim = s.pauseLayer[0];
    for (const z of [s.zones[1], s.zones[2]]) expect(z.depth).toBeGreaterThan(dim.depth);
  });

  it('Home leaves the round for Start, with no score screen', () => {
    const s = makeSprint();
    tapZone(s.zones[0]);
    tapZone(s.zones[2]); // Home
    expect(s.scene.start).toHaveBeenCalledTimes(1);
    expect(s.scene.start).toHaveBeenCalledWith('Start');
    for (let i = 0; i < 200; i++) s.update(0, 200);
    expect(s.scene.start).toHaveBeenCalledTimes(1);
  });

  it('pausing pauses the music, and coming back to the tab while paused keeps it quiet', () => {
    const s = makeSprint({ audio: ['boop', 'sneeze', 'music'] });
    tapZone(s.zones[0]);
    expect(s.music.pause).toHaveBeenCalled();
    s.game.events.emit('hidden');
    s.game.events.emit('visible');
    expect(s.music.resume).not.toHaveBeenCalled();
    tapZone(s.zones[1]);
    expect(s.music.resume).toHaveBeenCalledTimes(1);
  });

  it('photo swap keeps the nose in place and switches the hitbox at once', () => {
    const s = makeSprint();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    s.photoIndex = 0;
    s.sprite.setTexture('a');
    s.fitDog();
    s.sprite.setPosition(360, 700);
    s.boopsSinceSwap = C.SPRINT_SWAP_EVERY - 1;
    tapNose(s);
    expect(s.swapTimer).toBeTruthy();
    s.tweens.finishAll();
    s.tweens.finishAll(); // settle the squish so the pose is at rest
    const before = noseCentre(s.sprite, s.photo.nose);
    s.delayed[0].fn();
    expect(s.photo.key).toBe('b');
    expect(s.sprite.key).toBe('b');
    const after = noseCentre(s.sprite, s.photo.nose);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
    expect(fullyVisible(s)).toBe(true);
    // The new nose is the live hitbox.
    tapNose(s);
    expect(s.round.score).toBe(2);
  });

  // Amanda, Dec 9: every boop is rewarded with a new photo; on Random, a random pet each boop.
  // Amanda, Dec 9: every boop was too busy; a new picture every few boops (SPRINT_SWAP_EVERY).
  it('swaps to a different photo every SPRINT_SWAP_EVERY boops, not before', () => {
    const s = makeSprint();
    vi.spyOn(Math, 'random').mockReturnValue(0.99); // no sneeze
    s.photoIndex = 0;
    s.sprite.setTexture('a');
    const swaps = () => s.delayed.filter((t) => t.ms === C.PHOTO_SWAP_DELAY_MS);
    for (let i = 1; i < C.SPRINT_SWAP_EVERY; i++) {
      tapNose(s);
      expect(swaps().length).toBe(0);
    }
    tapNose(s);
    expect(swaps().length).toBe(1);
    swaps()[0].fn();
    expect(s.photo.key).toBe('b');
  });

  it('on Random, each boop can bring a different pet, nose in the same place', () => {
    const two = [ROSTER[0], { id: 'snorri', name: 'Snorri', photos: [{ key: 'b', nose: { x: 0.3, y: 0.4, r: 0.05 } }] }];
    const parts = fakeSceneParts({ roster: two });
    const s = new Sprint();
    Object.assign(s, parts);
    vi.spyOn(Math, 'random').mockReturnValue(0); // Tek first
    s.init({ selection: 'random' });
    s.create();
    expect(s.dog.id).toBe('tek');
    s.sprite.setPosition(360, 700);
    Math.random.mockReturnValue(0.99); // Snorri next, no sneeze
    s.boopsSinceSwap = C.SPRINT_SWAP_EVERY - 1;
    tapNose(s);
    s.tweens.finishAll();
    s.tweens.finishAll();
    const before = noseCentre(s.sprite, s.photo.nose);
    s.delayed.find((t) => t.ms === C.PHOTO_SWAP_DELAY_MS).fn();
    expect(s.dog.id).toBe('snorri');
    expect(s.sprite.key).toBe('b');
    const after = noseCentre(s.sprite, s.photo.nose);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('a picked dog stays that dog when photos swap', () => {
    const two = [ROSTER[0], { id: 'snorri', name: 'Snorri', photos: [{ key: 'b', nose: { x: 0.3, y: 0.4, r: 0.05 } }] }];
    const s = makeSprint({ roster: two });
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    s.boopsSinceSwap = C.SPRINT_SWAP_EVERY - 1;
    tapNose(s);
    s.delayed.find((t) => t.ms === C.PHOTO_SWAP_DELAY_MS).fn();
    expect(s.dog.id).toBe('tek');
  });

  it('on a sneeze, the swap waits for the achoo pause', () => {
    const s = makeSprint();
    s.sneezes = { boop: () => true };
    s.boopsSinceSwap = C.SPRINT_SWAP_EVERY - 1;
    tapNose(s);
    expect(s.swapTimer.ms).toBe(C.SNEEZE_PAUSE_MS);
  });

  it('on Random, a swap never shows the same picture again', () => {
    const one = [{ id: 'pet', name: 'Pet', photos: [{ key: 'a', nose: { x: 0.5, y: 0.6, r: 0.06 } }] }, { id: 'snorri', name: 'Snorri', photos: [{ key: 'b', nose: { x: 0.3, y: 0.4, r: 0.05 } }] }];
    const s = new Sprint();
    Object.assign(s, fakeSceneParts({ roster: one }));
    vi.spyOn(Math, 'random').mockReturnValue(0); // the pet, and the pet again if allowed
    s.init({ selection: 'random' });
    s.create();
    s.swapPhoto();
    expect(s.photo.key).toBe('b');
  });

  it("on Random, the score screen doesn't name one dog", () => {
    const s = new Sprint();
    Object.assign(s, fakeSceneParts({ roster: ROSTER }));
    s.init({ selection: 'random' });
    s.create();
    s.endRound();
    const call = s.scene.start.mock.calls.find((c) => c[0] === 'Results');
    expect(call?.[1].dogName).toBe('');
  });

  it('pauses on hidden, resumes on visible, and removes listeners on shutdown', () => {
    const s = makeSprint();
    s.game.events.emit('hidden');
    expect(s.scene.pause).toHaveBeenCalledTimes(1);
    s.game.events.emit('visible');
    expect(s.scene.resume).toHaveBeenCalledTimes(1);
    s.events.emit('shutdown');
    expect(s.game.events.count('hidden')).toBe(0);
    expect(s.game.events.count('visible')).toBe(0);
    expect(s.input.count('pointerdown')).toBe(0);
  });

  it('plays looping music with a rising rate when the track exists', () => {
    const s = makeSprint({ audio: ['boop', 'sneeze', 'music'] });
    expect(s.sound.add).toHaveBeenCalledWith('music', { loop: true, volume: C.MUSIC_VOLUME });
    expect(C.MUSIC_VOLUME).toBeGreaterThan(0);
    expect(C.MUSIC_VOLUME).toBeLessThan(1); // under the boops and sneeze
    for (let i = 0; i < 25 * 60; i++) s.update(0, 1000 / 60);
    const rates = s.music.setRate.mock.calls.map((c) => c[0]);
    expect(rates.length).toBeGreaterThan(0);
    expect(rates.every((r, i) => i === 0 || r >= rates[i - 1])).toBe(true);
    expect(Math.max(...rates)).toBeLessThanOrEqual(C.MUSIC_MAX_RATE);
  });
});
