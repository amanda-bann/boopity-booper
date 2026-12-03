// "Add your dog": open the device photo picker, clean the photo, go to the crop step.
import { processPhoto, PhotoError, FRIENDLY_PHOTO_ERROR } from './photo.js';

let pending = null; // cleanup for a picker that was opened but never answered

/**
 * Call this directly inside the tap handler. iOS only opens the picker when
 * input.click() runs synchronously in a user gesture, so nothing here awaits before it.
 *
 * On a good photo it starts the 'PhotoCrop' scene with { blob, width, height }.
 * On a bad one it calls onError(FRIENDLY_PHOTO_ERROR). If the player cancels, nothing
 * happens. `onBusy(true/false)` (optional) brackets the decode, which can take a moment.
 * Returns false when the picker could not be opened.
 */
export function openPhotoPicker(scene, { onError, onBusy } = {}, deps = {}) {
  const input = deps.input ?? (typeof document !== 'undefined' ? document.getElementById('photo-input') : null);
  const process = deps.processPhoto ?? processPhoto;
  if (!input) {
    onError?.(FRIENDLY_PHOTO_ERROR);
    return false;
  }
  pending?.(); // a picker opened earlier and cancelled without a 'cancel' event
  input.value = ''; // so picking the same photo again still fires 'change'

  const cleanup = () => {
    input.removeEventListener('change', onChange);
    input.removeEventListener('cancel', cleanup);
    if (pending === cleanup) pending = null;
  };
  async function onChange() {
    cleanup();
    const file = input.files?.[0];
    input.value = ''; // let go of the File: only the re-encoded pixels are kept
    if (!file) return;
    onBusy?.(true);
    let photo;
    try {
      photo = await process(file);
    } catch (e) {
      onBusy?.(false);
      onError?.(e instanceof PhotoError ? e.message : FRIENDLY_PHOTO_ERROR);
      return;
    }
    onBusy?.(false);
    scene.scene.start('PhotoCrop', { blob: photo.blob, width: photo.width, height: photo.height });
  }

  input.addEventListener('change', onChange);
  input.addEventListener('cancel', cleanup); // Chrome 113+, Safari 16.4+
  pending = cleanup;
  input.click();
  return true;
}
