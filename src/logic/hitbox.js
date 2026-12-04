// Nose hitbox maths. Pure functions so they are easy to unit test.
//
// `sprite` needs: x, y, width, height (texture size), scaleX, scaleY, rotation (radians),
// originX, originY. A Phaser Image has all of these.
// `nose` is { x, y, r } as 0-1 fractions of the image (r is a fraction of the image width).

/** Where the nose centre is drawn on screen, following scale and rotation. */
export function noseCentre(sprite, nose) {
  const lx = (nose.x - sprite.originX) * sprite.width * sprite.scaleX;
  const ly = (nose.y - sprite.originY) * sprite.height * sprite.scaleY;
  const cos = Math.cos(sprite.rotation || 0);
  const sin = Math.sin(sprite.rotation || 0);
  return { x: sprite.x + lx * cos - ly * sin, y: sprite.y + lx * sin + ly * cos };
}

/**
 * Hitbox radius in game px: the drawn nose radius, but never smaller than
 * half of MIN_HITBOX_PX CSS px. `cssToGame` is how many game px make one CSS px
 * (Phaser's scale.displayScale.x). For a mouse/trackpad click pass `mouse: true`
 * with `mouseScale` and `minHitboxMouseCss` for the bigger cursor target.
 */
export function noseRadius(
  sprite,
  nose,
  { minHitboxCss = 44, cssToGame = 1, mouse = false, mouseScale = 1, minHitboxMouseCss = minHitboxCss } = {},
) {
  const drawn = nose.r * sprite.width * Math.abs(sprite.scaleX);
  if (mouse) return Math.max(drawn * mouseScale, (minHitboxMouseCss / 2) * cssToGame);
  return Math.max(drawn, (minHitboxCss / 2) * cssToGame);
}

/**
 * True when a Phaser pointer is a mouse or trackpad (not a finger or pen).
 * Phaser listens to mouse and touch events, so `wasTouch` tells them apart;
 * a PointerEvent's pointerType is used when there is one.
 */
export function isMousePointer(pointer) {
  const type = pointer?.event?.pointerType;
  if (type) return type === 'mouse';
  return pointer?.wasTouch === false;
}

/** True when the tap lands inside the nose hitbox (a circle test). */
export function isBoop(pointer, sprite, nose, opts) {
  const c = noseCentre(sprite, nose);
  const r = noseRadius(sprite, nose, opts);
  const dx = pointer.x - c.x;
  const dy = pointer.y - c.y;
  return dx * dx + dy * dy <= r * r;
}
