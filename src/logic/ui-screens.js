// Pure helpers for the Start, Results and Hud screens (no Phaser).
import { RANDOM } from '../data/roster.js';

/** "1 boop", "23 boops", "0 boops". */
export const boopsLabel = (n) => `${n} ${n === 1 ? 'boop' : 'boops'}`;

/**
 * Ignore taps for the first `ms` after `startedAt` (scene time).
 * `isOpen(now)` is true once the guard time has passed.
 */
export function createTapGuard(startedAt, ms) {
  return {
    isOpen: (now) => now - startedAt >= ms,
    progress: (now) => (ms <= 0 ? 1 : Math.max(0, Math.min(1, (now - startedAt) / ms))),
  };
}

/** A stored selection that is no longer in the roster falls back to Random. */
export function resolveSelection(stored, roster) {
  if (!stored || stored === RANDOM) return RANDOM;
  return roster.some((d) => d.id === stored) ? stored : RANDOM;
}

export const deviceDogs = (roster) => roster.filter((d) => d.source === 'device');

export const canAddDog = (roster, max) => deviceDogs(roster).length < max;

/** 'user:abc' -> 'abc' (the IndexedDB key). */
export const storeIdFromDogId = (id) => (id.startsWith('user:') ? id.slice('user:'.length) : id);

/** Tek (or the first dog when Tek is missing). */
/** The bubble line for Tek's nth pop-up (0 = the first): cycles through the lines. */
export const bubbleLine = (lines, n) => (lines.length ? lines[n % lines.length] : '');

/**
 * Who pops up on the start screen. A player's own pet when they have one (Amanda, Dec 6): the
 * selected one if it's theirs, else the one added last. Otherwise Tek, else the first dog.
 */
export const findHost = (roster, selection = null) => {
  const mine = roster.filter((d) => d.source === 'device');
  if (mine.length) return mine.find((d) => d.id === selection) ?? mine[mine.length - 1];
  return roster.find((d) => d.id === 'tek') ?? roster[0] ?? null;
};

/** The picker's chips, in order: Random, each dog, then Add. */
export function pickerChips(roster) {
  return [
    { kind: 'random', id: RANDOM, label: 'Random' },
    ...roster.map((d) => ({ kind: 'dog', id: d.id, label: d.name, device: d.source === 'device' })),
    { kind: 'add', id: null, label: '+ Your pet' },
  ];
}

export const parseMuted = (stored) => stored === '1' || stored === 'true';
export const serializeMuted = (muted) => (muted ? '1' : '0');

/**
 * A scene's start data, used once. Phaser keeps a scene's last start data when it is started
 * again without any, so a one-time message ("… is saved on this device") would come back on
 * every later visit (Amanda, Dec 9). Returns the data and empties it.
 */
export function takeOnceData(settings) {
  const data = settings?.data ?? {};
  if (settings) settings.data = {};
  return data;
}

/** Which screen's painting the score screen uses: Chill's own after Chill (Amanda, Dec 9). */
export const resultsBackground = (mode) => (mode === 'chill' ? 'chill' : 'results');
