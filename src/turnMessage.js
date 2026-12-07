// "Turn your phone upright to play": the game is portrait-only, so phones held sideways get a
// message over the game (the #turn-msg element in index.html).
//
// It asks the device which way it is held. It must NOT look at the page's shape: on an iPhone
// the keyboard makes the visible page short and wide, and a shape check then took typing your
// dog's name for a sideways phone and covered the screen (Amanda's iPhone test, Dec 6).

const PHONE_MAX_SHORT_SIDE = 540; // CSS px; tablets (wider) can play sideways

/**
 * Pure: should the turn message show?
 *   orientationType  screen.orientation.type, e.g. 'landscape-primary' (may be missing)
 *   windowOrientation  the older window.orientation in degrees (iOS before 16.4), may be missing
 *   shortSide        the screen's short side in CSS px
 *   coarse           true on touch screens (laptops never see the message)
 *   typing           true while a text box has focus
 */
export function shouldShowTurnMessage({ orientationType, windowOrientation, shortSide, coarse, typing }) {
  if (!coarse || typing) return false;
  if (!(shortSide > 0) || shortSide > PHONE_MAX_SHORT_SIDE) return false;
  if (typeof orientationType === 'string' && orientationType) return orientationType.startsWith('landscape');
  if (typeof windowOrientation === 'number') return Math.abs(windowOrientation) === 90;
  return false; // can't tell: never block the game
}

const isTextBox = (el) => !!el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type !== 'file'));

/** Keep #turn-msg in step with the device. Call once at start-up. */
export function watchTurnMessage(win = typeof window !== 'undefined' ? window : null) {
  const el = win?.document?.getElementById('turn-msg');
  if (!el) return () => {};
  const update = () => {
    const show = shouldShowTurnMessage({
      orientationType: win.screen?.orientation?.type,
      windowOrientation: typeof win.orientation === 'number' ? win.orientation : undefined,
      shortSide: Math.min(win.screen?.width || 0, win.screen?.height || 0),
      coarse: !!win.matchMedia?.('(pointer: coarse)').matches,
      typing: isTextBox(win.document.activeElement),
    });
    el.classList.toggle('show', show);
  };
  const later = () => setTimeout(update, 0); // focus moves after focusout fires
  win.screen?.orientation?.addEventListener?.('change', update);
  win.addEventListener('orientationchange', update);
  win.addEventListener('resize', update);
  win.document.addEventListener('focusin', update);
  win.document.addEventListener('focusout', later);
  update();
  return update;
}
