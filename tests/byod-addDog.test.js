import { describe, it, expect, vi } from 'vitest';
import { openPhotoPicker } from '../src/byod/addDog.js';
import { PhotoError, FRIENDLY_PHOTO_ERROR } from '../src/byod/photo.js';

class FakeInput extends EventTarget {
  constructor() {
    super();
    this.value = 'C:\\fakepath\\old.jpg';
    this.files = [];
    this.clicks = 0;
    this.listeners = 0;
  }
  addEventListener(t, f, o) {
    this.listeners++;
    super.addEventListener(t, f, o);
  }
  removeEventListener(t, f, o) {
    this.listeners--;
    super.removeEventListener(t, f, o);
  }
  click() {
    this.clicks++;
  }
  pick(file) {
    this.files = file ? [file] : [];
    this.dispatchEvent(new Event('change'));
  }
}
const fakeScene = () => ({ scene: { start: vi.fn() } });
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('openPhotoPicker', () => {
  it('resets the value and clicks synchronously', () => {
    const input = new FakeInput();
    const process = vi.fn();
    openPhotoPicker(fakeScene(), {}, { input, processPhoto: process });
    expect(input.clicks).toBe(1); // before any await: the iOS user-gesture rule
    expect(input.value).toBe('');
  });

  it('a good photo starts PhotoCrop with only the cleaned blob', async () => {
    const input = new FakeInput();
    const scene = fakeScene();
    const blob = new Blob(['px'], { type: 'image/webp' });
    const process = vi.fn(async () => ({ blob, width: 720, height: 540 }));
    const busy = [];
    openPhotoPicker(scene, { onBusy: (b) => busy.push(b) }, { input, processPhoto: process });
    const file = new Blob(['exif'], { type: 'image/jpeg' });
    input.pick(file);
    await flush();
    expect(process).toHaveBeenCalledWith(file);
    expect(scene.scene.start).toHaveBeenCalledWith('PhotoCrop', { blob, width: 720, height: 540 });
    expect(scene.scene.start.mock.calls[0][1].blob).not.toBe(file);
    expect(busy).toEqual([true, false]);
    expect(input.value).toBe('');
    expect(input.listeners).toBe(0);
  });

  it('a bad photo calls onError with the friendly message and stays put', async () => {
    const input = new FakeInput();
    const scene = fakeScene();
    const onError = vi.fn();
    const process = vi.fn(async () => {
      throw new PhotoError(FRIENDLY_PHOTO_ERROR);
    });
    openPhotoPicker(scene, { onError }, { input, processPhoto: process });
    input.pick(new Blob(['x']));
    await flush();
    expect(onError).toHaveBeenCalledWith(FRIENDLY_PHOTO_ERROR);
    expect(scene.scene.start).not.toHaveBeenCalled();
  });

  it('unexpected errors still show the friendly message', async () => {
    const input = new FakeInput();
    const onError = vi.fn();
    openPhotoPicker(fakeScene(), { onError }, { input, processPhoto: async () => { throw new Error('weird'); } });
    input.pick(new Blob(['x']));
    await flush();
    expect(onError).toHaveBeenCalledWith(FRIENDLY_PHOTO_ERROR);
  });

  it('does not leak listeners when cancelled or opened again', () => {
    const input = new FakeInput();
    const deps = { input, processPhoto: vi.fn() };
    openPhotoPicker(fakeScene(), {}, deps);
    input.dispatchEvent(new Event('cancel'));
    expect(input.listeners).toBe(0);
    openPhotoPicker(fakeScene(), {}, deps); // no cancel event (older browsers)…
    openPhotoPicker(fakeScene(), {}, deps); // …the earlier listener is removed
    expect(input.listeners).toBe(2); // change + cancel for the latest picker only
  });

  it('a change with no file does nothing', async () => {
    const input = new FakeInput();
    const scene = fakeScene();
    const process = vi.fn();
    openPhotoPicker(scene, {}, { input, processPhoto: process });
    input.pick(null);
    await flush();
    expect(process).not.toHaveBeenCalled();
    expect(scene.scene.start).not.toHaveBeenCalled();
  });

  it('reports an error when the input is missing', () => {
    const onError = vi.fn();
    expect(openPhotoPicker(fakeScene(), { onError }, { input: null })).toBe(false);
  });
});
