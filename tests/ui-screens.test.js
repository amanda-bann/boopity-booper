import { describe, it, expect } from 'vitest';
import {
  boopsLabel,
  resultsBackground,
  takeOnceData,
  createTapGuard,
  resolveSelection,
  canAddDog,
  storeIdFromDogId,
  findHost,
  openingSelection,
  pickerChips,
  parseMuted,
  serializeMuted,
} from '../src/logic/ui-screens.js';
import { RANDOM } from '../src/data/roster.js';

const roster = [
  { id: 'tek', name: 'Tek', source: 'built-in' },
  { id: 'snorri', name: 'Snorri', source: 'built-in' },
  { id: 'user:a1', name: '<b>Rex</b>', source: 'device' },
];

describe('boopsLabel', () => {
  it('pluralises', () => {
    expect(boopsLabel(23)).toBe('23 boops');
    expect(boopsLabel(1)).toBe('1 boop');
    expect(boopsLabel(0)).toBe('0 boops');
  });
});

describe('createTapGuard', () => {
  it('ignores taps for the first 500 ms', () => {
    const g = createTapGuard(1000, 500);
    expect(g.isOpen(1000)).toBe(false);
    expect(g.isOpen(1499)).toBe(false);
    expect(g.isOpen(1500)).toBe(true);
    expect(g.progress(1250)).toBe(0.5);
    expect(g.progress(5000)).toBe(1);
  });
});

describe('resolveSelection', () => {
  it('defaults to Random on a first visit', () => {
    expect(resolveSelection(null, roster)).toBe(RANDOM);
  });
  it('keeps a dog that still exists', () => {
    expect(resolveSelection('user:a1', roster)).toBe('user:a1');
  });
  it('falls back to Random for a stale id', () => {
    expect(resolveSelection('user:gone', roster)).toBe(RANDOM);
  });
});

describe('player dogs', () => {
  it('limits adding at the max', () => {
    expect(canAddDog(roster, 5)).toBe(true);
    const full = [...roster, ...[2, 3, 4, 5].map((n) => ({ id: `user:${n}`, source: 'device' }))];
    expect(canAddDog(full, 5)).toBe(false);
  });
  it('strips the user: prefix for the store', () => {
    expect(storeIdFromDogId('user:a1')).toBe('a1');
  });
  it('finds Tek, else the first dog, when the player has no pets', () => {
    const builtIns = roster.filter((d) => d.source !== 'device');
    expect(findHost(builtIns).id).toBe('tek');
    expect(findHost(builtIns.slice(1)).id).toBe('snorri');
    expect(findHost([])).toBeNull();
  });
  // Amanda, Dec 9: whoever is selected pops up, so you can see who you'll play.
  it('hosts the selected dog, built-in or theirs', () => {
    const pets = [...roster, { id: 'user:b2', name: 'Mochi', source: 'device' }];
    expect(findHost(pets, 'snorri').id).toBe('snorri');
    expect(findHost(pets, 'tek').id).toBe('tek');
    expect(findHost(pets, 'user:a1').id).toBe('user:a1');
  });
  it('with nothing (or a missing dog) selected: their newest pet, else Tek', () => {
    const pets = [...roster, { id: 'user:b2', name: 'Mochi', source: 'device' }];
    expect(findHost(pets).id).toBe('user:b2');
    expect(findHost(pets, 'user:gone').id).toBe('user:b2');
    expect(findHost(roster.slice(0, 2), 'user:gone').id).toBe('tek');
  });
  it('with Random selected: any dog, from the whole roster', () => {
    expect(findHost(roster, RANDOM, () => 0).id).toBe('tek');
    expect(findHost(roster, RANDOM, () => 0.5).id).toBe('snorri');
    expect(findHost(roster, RANDOM, () => 0.99).id).toBe('user:a1');
  });
  it('with Random, avoids showing the same dog twice in a row when there is a choice', () => {
    expect(findHost(roster, RANDOM, () => 0, 'tek').id).toBe('snorri');
    expect(findHost(roster.slice(0, 1), RANDOM, () => 0, 'tek').id).toBe('tek');
  });
  it('lists chips as Random, dogs, then Add, keeping names as plain strings', () => {
    const chips = pickerChips(roster);
    expect(chips.map((c) => c.kind)).toEqual(['random', 'dog', 'dog', 'dog', 'add']);
    expect(chips[3]).toMatchObject({ id: 'user:a1', label: '<b>Rex</b>', device: true });
  });
});

describe('mute storage', () => {
  it('round-trips', () => {
    expect(parseMuted(serializeMuted(true))).toBe(true);
    expect(parseMuted(serializeMuted(false))).toBe(false);
    expect(parseMuted(null)).toBe(false);
  });
});

describe('Tek\'s speech bubble lines', () => {
  it('starts with how to play, then alternates on every pop-up', async () => {
    const { bubbleLine } = await import('../src/logic/ui-screens.js');
    const { UI_BUBBLE_LINES } = await import('../src/config.js');
    expect(UI_BUBBLE_LINES[0]).toBe('Boop my nose to play!');
    expect(UI_BUBBLE_LINES).toContain('Wanna play? Let’s go!');
    expect([0, 1, 2, 3].map((i) => bubbleLine(UI_BUBBLE_LINES, i))).toEqual([
      'Boop my nose to play!',
      'Wanna play? Let’s go!',
      'Boop my nose to play!',
      'Wanna play? Let’s go!',
    ]);
  });
  it('copes with one line or none', async () => {
    const { bubbleLine } = await import('../src/logic/ui-screens.js');
    expect(bubbleLine(['Hi'], 5)).toBe('Hi');
    expect(bubbleLine([], 0)).toBe('');
  });
});

// Amanda, Dec 9: "Testy is saved on this device" came back on every return to Home. Phaser keeps a
// scene's last start data when it's started again without any (Systems.start only replaces
// settings.data when data is passed), so a one-time message has to be used up when read.
describe('takeOnceData', () => {
  it('returns the start data, then clears it so a later plain start has none', () => {
    const settings = { data: { toast: 'Testy is saved on this device', select: 'user:1' } };
    expect(takeOnceData(settings)).toEqual({ toast: 'Testy is saved on this device', select: 'user:1' });
    // Phaser's scene.start('Start') with no data leaves settings.data as it was:
    expect(takeOnceData(settings)).toEqual({});
  });
  it('copes with no data', () => {
    expect(takeOnceData({})).toEqual({});
    expect(takeOnceData(undefined)).toEqual({});
  });
});

// Amanda, Dec 9: Chill's "All done!" keeps Chill's own background; Sprint's "Time's up!" keeps its own.
describe('resultsBackground', () => {
  it('uses the Chill painting after Chill', () => expect(resultsBackground('chill')).toBe('chill'));
  it('uses the results painting after Sprint', () => expect(resultsBackground('sprint')).toBe('results'));
  it('defaults to the results painting', () => expect(resultsBackground(undefined)).toBe('results'));
});

// Amanda, Dec 9: opening the game selects their newest pet, else Tek.
describe('openingSelection', () => {
  it("picks the player's newest pet", () => {
    const pets = [...roster, { id: 'user:b2', name: 'Mochi', source: 'device' }];
    expect(openingSelection(pets)).toBe('user:b2');
  });
  it('picks Tek with no pets', () => expect(openingSelection(roster.slice(0, 2))).toBe('tek'));
  it('falls back to the first dog, then Random', () => {
    expect(openingSelection([{ id: 'snorri', source: 'built-in' }])).toBe('snorri');
    expect(openingSelection([])).toBe(RANDOM);
  });
});
