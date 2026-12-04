// iPhone Safari silences web audio when the ring/silent switch is on silent, even in
// headphones, while video sites keep playing. Asking for a 'playback' audio session
// (Safari 17+) makes the game behave like those: it plays whenever the volume is up.
// The game's own mute button still works. Other browsers have no audioSession: no-op.
export function useMediaAudioSession(nav = globalThis.navigator) {
  try {
    if (nav?.audioSession && 'type' in nav.audioSession) {
      nav.audioSession.type = 'playback';
      return true;
    }
  } catch {
    /* not allowed here: keep the default */
  }
  return false;
}
