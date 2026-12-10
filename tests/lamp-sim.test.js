import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { glassAt, createWax, stepWax, createDogBlob, stepDogBlob, pokeDog, dogWobble } from '../src/logic/lampSim.js';
import { MAX_FRAME_DELTA_MS, LAMP_POKE_PUSH, LAMP_WOBBLE, LAMP_JIGGLE_MS } from '../src/config.js';

// Small seeded rng so every run is the same.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A tapered glass: rows every 4 px from y=100 to y=900, centred on x=300, half-width 150 -> 250.
const half = (y) => 150 + (100 * (y - 100)) / 800;
const rows = [];
for (let y = 100; y <= 900; y += 4) rows.push([y, 300 - half(y), 300 + half(y)]);
const tapered = { top: 100, bottom: 900, rows };

// Amanda's real lamp (Task 1): narrow joins under the cap and above the base.
const real = JSON.parse(readFileSync(new URL('../public/assets/lamp/glass.json', import.meta.url), 'utf8')).glass;

const EPS = 1e-6;
function expectInside(profile, b) {
  const g = glassAt(profile, b.y);
  expect(g).not.toBeNull();
  expect(b.x - b.r).toBeGreaterThanOrEqual(g.left - EPS);
  expect(b.x + b.r).toBeLessThanOrEqual(g.right + EPS);
  expect(b.y - b.r).toBeGreaterThanOrEqual(profile.top - EPS);
  expect(b.y + b.r).toBeLessThanOrEqual(profile.bottom + EPS);
}

describe('glassAt', () => {
  it('glassAt interpolates between rows and is null outside the glass', () => {
    expect(glassAt(tapered, 100)).toEqual({ left: 150, right: 450 });
    const g = glassAt(tapered, 102);
    expect(g.left).toBeCloseTo(149.75, 6);
    expect(g.right).toBeCloseTo(450.25, 6);
    expect(glassAt(tapered, 500)).toEqual({ left: 100, right: 500 });
    expect(glassAt(tapered, 900)).toEqual({ left: 50, right: 550 });
    expect(glassAt(tapered, 99.9)).toBeNull();
    expect(glassAt(tapered, 900.1)).toBeNull();
  });
  it('uses the nearest row between the last row and bottom (and top and the first row)', () => {
    const p = { top: 10, bottom: 31, rows: [[12, 5, 50], [20, 0, 60], [28, 8, 40]] };
    expect(glassAt(p, 30.5)).toEqual({ left: 8, right: 40 });
    expect(glassAt(p, 31)).toEqual({ left: 8, right: 40 });
    expect(glassAt(p, 10)).toEqual({ left: 5, right: 50 });
    expect(glassAt(p, 9)).toBeNull();
    expect(glassAt(real, 727)).toEqual({ left: 87, right: 157 });
  });
});

describe('wax', () => {
  it('blobs stay inside the glass over 10 minutes of 33 ms steps', () => {
    for (const profile of [tapered, real]) {
      const rng = mulberry32(1);
      const wax = createWax({ profile, rng });
      expect(wax.blobs).toHaveLength(6);
      for (let ms = 0; ms < 600_000; ms += 33) {
        stepWax(wax, 33, rng);
        for (const b of wax.blobs) expectInside(profile, b);
        expect(wax.base.swell).toBeGreaterThanOrEqual(0);
        expect(wax.base.swell).toBeLessThanOrEqual(1);
      }
    }
  });

  it('every blob reaches the top third and the bottom third within 10 minutes', () => {
    for (const reduced of [false, true]) {
      const rng = mulberry32(2);
      const wax = createWax({ profile: tapered, rng, reduced });
      const third = (tapered.bottom - tapered.top) / 3;
      const top = wax.blobs.map(() => false);
      const bottom = wax.blobs.map(() => false);
      const phases = new Set();
      // Reduced motion halves the speeds, so give it twice as long.
      for (let ms = 0; ms < (reduced ? 1_200_000 : 600_000); ms += 33) {
        stepWax(wax, 33, rng);
        wax.blobs.forEach((b, i) => {
          if (b.y < tapered.top + third) top[i] = true;
          if (b.y > tapered.bottom - third) bottom[i] = true;
          phases.add(b.phase);
        });
      }
      expect(top.every(Boolean)).toBe(true);
      expect(bottom.every(Boolean)).toBe(true);
      expect([...phases].sort()).toEqual(['pool', 'rest', 'rise', 'sink']);
    }
  });

  it('blobs leave the base one at a time', () => {
    const rng = mulberry32(3);
    const wax = createWax({ profile: tapered, rng });
    expect(wax.blobs.every((b) => b.phase === 'rest')).toBe(true);
    const leaves = [];
    const prev = wax.blobs.map((b) => b.phase);
    for (let ms = 0; ms < 300_000; ms += 33) {
      stepWax(wax, 33, rng);
      wax.blobs.forEach((b, i) => {
        if (prev[i] === 'rest' && b.phase === 'rise') leaves.push(ms);
        prev[i] = b.phase;
      });
    }
    expect(leaves.length).toBeGreaterThan(6);
    for (let i = 1; i < leaves.length; i++) expect(leaves[i] - leaves[i - 1]).toBeGreaterThanOrEqual(2000);
  });

  it('wax squashes into ovals mid-rise and is round otherwise (sq 0.6..1)', () => {
    const rng = mulberry32(4);
    const wax = createWax({ profile: tapered, rng });
    let minRiseSq = 1;
    for (let ms = 0; ms < 300_000; ms += 33) {
      stepWax(wax, 33, rng);
      for (const b of wax.blobs) {
        expect(b.sq).toBeGreaterThanOrEqual(0.6);
        expect(b.sq).toBeLessThanOrEqual(1);
        if (b.phase === 'rise') minRiseSq = Math.min(minRiseSq, b.sq);
        if (b.phase === 'rest') expect(b.sq).toBeGreaterThan(0.95);
      }
    }
    expect(minRiseSq).toBeLessThan(0.8);
  });

  it('blobs sway sideways as they rise (walls out of play)', () => {
    const tall = { top: 0, bottom: 3000, rows: [[0, 0, 600], [3000, 0, 600]] };
    const rng = mulberry32(12);
    const wax = createWax({ profile: tall, count: 1, rng });
    const b = wax.blobs[0];
    const xs = [];
    for (let ms = 0; ms < 200_000 && xs.length * 33 < 60_000; ms += 33) {
      stepWax(wax, 33, rng);
      if (b.phase === 'rise') xs.push(b.x);
    }
    expect(xs.length * 33).toBeGreaterThanOrEqual(60_000);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThanOrEqual(0.5 * b.swayA);
  });

  it('tiny droplets now and then: they rise inside the glass and are gone at the cap', () => {
    for (const profile of [tapered, real]) {
      const rng = mulberry32(13);
      const wax = createWax({ profile, rng });
      expect(wax.drops).toEqual([]);
      let firstMs = null;
      let spawned = 0;
      let removed = 0;
      let prevLen = 0;
      let maxLen = 0;
      for (let ms = 0; ms < 600_000; ms += 33) {
        const before = new Set(wax.drops);
        stepWax(wax, 33, rng);
        const now = new Set(wax.drops);
        for (const d of now) if (!before.has(d)) spawned++;
        for (const d of before) if (!now.has(d)) removed++;
        if (firstMs === null && wax.drops.length > 0) firstMs = ms;
        for (const d of wax.drops) {
          expect(d.r).toBeGreaterThanOrEqual(3);
          expect(d.r).toBeLessThanOrEqual(6);
          expectInside(profile, d);
        }
        maxLen = Math.max(maxLen, wax.drops.length);
        prevLen = wax.drops.length;
      }
      expect(firstMs).not.toBeNull();
      expect(firstMs).toBeLessThan(120_000);
      expect(spawned).toBeGreaterThanOrEqual(10); // one every 20-40 s
      expect(spawned).toBeLessThanOrEqual(35);
      expect(removed).toBeGreaterThanOrEqual(spawned - maxLen);
      expect(maxLen).toBeLessThanOrEqual(6);
      expect(prevLen).toBeLessThanOrEqual(6);
    }
  });

  it('a huge dt is capped and blobs stay inside the glass', () => {
    const a = createWax({ profile: tapered, rng: mulberry32(5) });
    const rngA = mulberry32(6);
    for (let i = 0; i < 2000; i++) stepWax(a, 33, rngA); // get blobs moving
    const b = structuredClone(a);
    const before = a.blobs.map((bl) => ({ x: bl.x, y: bl.y }));
    stepWax(a, 3_600_000, mulberry32(7));
    stepWax(b, MAX_FRAME_DELTA_MS, mulberry32(7));
    expect(a).toEqual(b);
    a.blobs.forEach((bl, i) => {
      expectInside(tapered, bl);
      expect(Math.hypot(bl.x - before[i].x, bl.y - before[i].y)).toBeLessThan(10);
    });
  });
});

describe('warm start', () => {
  it('warm: the lamp opens mid-flow (some blob rising or pooled), everything inside the glass', () => {
    for (const [profile, reduced] of [[tapered, false], [real, false], [tapered, true], [real, true]]) {
      const wax = createWax({ profile, rng: mulberry32(31), warm: true, reduced });
      expect(wax.blobs.some((b) => b.phase === 'rise' || b.phase === 'pool')).toBe(true);
      for (const b of wax.blobs) expectInside(profile, b);
      for (const d of wax.drops) expectInside(profile, d);
      expect(wax.base.swell).toBeGreaterThanOrEqual(0);
      expect(wax.base.swell).toBeLessThanOrEqual(1);
      // and it carries on from there, still inside
      const rng = mulberry32(32);
      for (let ms = 0; ms < 60_000; ms += 33) {
        stepWax(wax, 33, rng);
        for (const b of wax.blobs) expectInside(profile, b);
      }
    }
  });

  it('warm is deterministic with the given rng, and fast', () => {
    const a = createWax({ profile: real, rng: mulberry32(33), warm: true });
    const b = createWax({ profile: real, rng: mulberry32(33), warm: true });
    expect({ ...a, profile: null }).toEqual({ ...b, profile: null });
    const t0 = performance.now();
    createWax({ profile: real, rng: mulberry32(34), warm: true });
    expect(performance.now() - t0).toBeLessThan(200); // a few ms in practice; generous for slow CI
  });

  it('warm false (the default): the old cold start, every blob resting in the base', () => {
    for (const opts of [{}, { warm: false }]) {
      const wax = createWax({ profile: tapered, rng: mulberry32(35), ...opts });
      expect(wax.timeMs).toBe(0);
      expect(wax.blobs.every((b) => b.phase === 'rest')).toBe(true);
      expect(wax.drops).toHaveLength(0);
    }
    const cold = createWax({ profile: tapered, rng: mulberry32(36) });
    const explicit = createWax({ profile: tapered, rng: mulberry32(36), warm: false });
    expect({ ...cold, profile: null }).toEqual({ ...explicit, profile: null });
  });
});

describe('non-finite dt', () => {
  it('stepWax and stepDogBlob ignore NaN / Infinity / undefined instead of poisoning the state', () => {
    const wax = createWax({ profile: tapered, rng: mulberry32(21) });
    const dog = createDogBlob({ profile: tapered, r: 80, rng: mulberry32(22) });
    const rng = mulberry32(23);
    for (let i = 0; i < 500; i++) {
      stepWax(wax, 33, rng);
      stepDogBlob(dog, 33, rng);
    }
    const waxBefore = structuredClone({ ...wax, profile: null });
    const dogBefore = structuredClone({ ...dog, profile: null });
    for (const bad of [NaN, Infinity, -Infinity, undefined]) {
      stepWax(wax, bad, rng);
      stepDogBlob(dog, bad, rng);
    }
    expect({ ...wax, profile: null }).toEqual(waxBefore);
    expect({ ...dog, profile: null }).toEqual(dogBefore);
    stepWax(wax, 33, rng);
    stepDogBlob(dog, 33, rng);
    for (const v of [wax.timeMs, dog.timeMs, dog.x, dog.y, ...wax.blobs.flatMap((b) => [b.x, b.y])]) {
      expect(Number.isFinite(v)).toBe(true);
    }
  });
});

describe('dog blob', () => {
  const makeDog = (opts = {}) => createDogBlob({ profile: tapered, r: 80, rng: mulberry32(8), ...opts });

  it('follows the wax life, inside the glass (real lamp too)', () => {
    for (const profile of [tapered, real]) {
      const rng = mulberry32(9);
      const dog = createDogBlob({ profile, r: profile === real ? 60 : 80, rng });
      const phases = new Set();
      for (let ms = 0; ms < 900_000; ms += 33) {
        stepDogBlob(dog, 33, rng);
        expectInside(profile, dog);
        phases.add(dog.phase);
        if (ms % 20_000 === 0) pokeDog(dog, dog.x + dog.r * 0.5, dog.y - dog.r * 0.5);
      }
      expect([...phases].sort()).toEqual(['pool', 'rest', 'rise', 'sink']);
    }
  });

  it('pokeDog: a hit drifts away from the finger, then settles', () => {
    const rng = mulberry32(10);
    const dog = makeDog();
    const x0 = dog.x;
    expect(pokeDog(dog, dog.x - dog.r / 2, dog.y)).toBe(true);
    expect(dog.vx).toBeGreaterThan(0);
    expect(dog.jiggleT).toBeGreaterThan(0);
    for (let ms = 0; ms < 300; ms += 33) stepDogBlob(dog, 33, rng);
    expect(dog.x).toBeGreaterThan(x0 + 5);
    for (let ms = 300; ms < 5000; ms += 33) stepDogBlob(dog, 33, rng);
    expect(Math.abs(dog.vx)).toBeLessThan(0.05 * LAMP_POKE_PUSH);
    expect(Math.abs(dog.vy)).toBeLessThan(0.05 * LAMP_POKE_PUSH);
  });

  it('pokeDog: a miss returns false and changes nothing', () => {
    const dog = makeDog();
    const before = structuredClone(dog);
    expect(pokeDog(dog, dog.x + dog.r + 1, dog.y)).toBe(false);
    expect(pokeDog(dog, dog.x, dog.y - dog.r - 0.5)).toBe(false);
    expect(dog).toEqual(before);
  });

  it('dogWobble: jiggles after a poke and calms within LAMP_JIGGLE_MS; reduced motion stays within 3%', () => {
    const dev = ({ sx, sy }) => Math.max(Math.abs(sx - 1), Math.abs(sy - 1));
    const rng = mulberry32(11);
    const dog = makeDog();
    let t = 0;
    for (; t < 20_000; t += 33) {
      expect(dev(dogWobble(dog, t))).toBeLessThanOrEqual(LAMP_WOBBLE + EPS);
    }
    pokeDog(dog, dog.x, dog.y + 10);
    let peak = 0;
    let elapsed = 0;
    for (; elapsed < LAMP_JIGGLE_MS; elapsed += 20, t += 20) {
      stepDogBlob(dog, 20, rng);
      peak = Math.max(peak, dev(dogWobble(dog, t)));
    }
    expect(peak).toBeGreaterThan(LAMP_WOBBLE * 2);
    for (let i = 0; i < 500; i++, t += 33) {
      expect(dev(dogWobble(dog, t))).toBeLessThanOrEqual(LAMP_WOBBLE + EPS);
      if (i % 100 === 0) stepDogBlob(dog, 33, rng);
    }

    const calm = makeDog({ reduced: true });
    for (let i = 0; i < 20; i++) {
      pokeDog(calm, calm.x - 5, calm.y);
      for (let ms = 0; ms < 700; ms += 20, t += 20) {
        stepDogBlob(calm, 20, rng);
        expect(dev(dogWobble(calm, t))).toBeLessThanOrEqual(0.03 + EPS);
      }
    }
  });

  it('reduced motion drifts half as fast after a poke', () => {
    const full = makeDog();
    const calm = makeDog({ reduced: true });
    pokeDog(full, full.x - 10, full.y);
    pokeDog(calm, calm.x - 10, calm.y);
    expect(calm.vx).toBeCloseTo(full.vx / 2, 6);
  });
});
