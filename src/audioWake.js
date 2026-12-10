// iPhone (Amanda's test, Dec 10): after switching to another app and back, the music played for
// half a second and then all sound stopped until a reload. When the page comes back, Phaser
// (onGameVisible in its WebAudioSoundManager) suspends and resumes the audio context 100 ms later,
// and keeps calling resume() every frame, but never from a tap. Safari only reliably restarts
// audio from a user gesture, so the context stays suspended. Phaser's own tap-to-unlock runs only
// once, at startup. This adds a permanent one: any tap or key while the sound is off resumes it.
// Paused sounds (the music) carry on by themselves once the context runs again.

/** User gestures iOS accepts for starting audio. */
export const WAKE_EVENTS = ['touchend', 'pointerup', 'mouseup', 'keydown'];

export function wakeAudioOnTap(game, target = globalThis.window) {
  if (!target?.addEventListener) return;
  const wake = () => {
    try {
      const ctx = game?.sound?.context;
      if (!ctx || ctx.state === 'running' || ctx.state === 'closed') return;
      ctx.resume()?.catch?.(() => {});
    } catch {
      /* no Web Audio here: nothing to wake */
    }
  };
  // Capture, so the game's own input handling can't stop the event first.
  for (const type of WAKE_EVENTS) target.addEventListener(type, wake, { capture: true, passive: true });
}
