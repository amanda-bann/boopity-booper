// While background removal runs, refuse every fetch() to another origin.
//
// Why: the MediaPipe Tasks bundle has a built-in usage logger that POSTs task stats
// (no image data) to https://odml.pa.googleapis.com/v1/log every 60 s and when a task is
// closed. The CSP (connect-src falls back to default-src 'self') already blocks it; this
// guard is a second lock that does not depend on the CSP, so nothing leaves the device
// even if the CSP is ever loosened. Same-origin fetches (our own WASM and model) pass.

/** Wrap a fetch function so it rejects any URL that is not on `origin`. */
export function sameOriginFetch(fetchImpl, origin, onBlocked) {
  return function guardedFetch(input, init) {
    let url;
    try {
      const raw = typeof input === 'string' || input instanceof URL ? String(input) : input?.url;
      url = new URL(raw, origin);
    } catch {
      url = null;
    }
    if (!url || url.origin !== origin) {
      onBlocked?.(url ? url.origin : String(input));
      return Promise.reject(new TypeError('Blocked: Boopity Booper never sends data to other sites'));
    }
    return fetchImpl(input, init);
  };
}

let depth = 0;
let saved = null;

/**
 * Run `fn` (async) with globalThis.fetch limited to this page's origin, then put the
 * original fetch back. Nested calls share one guard.
 */
export async function withSameOriginFetch(fn, g = globalThis) {
  if (depth++ === 0) {
    saved = g.fetch;
    const origin = g.location?.origin;
    if (saved && origin) {
      g.fetch = sameOriginFetch(saved.bind(g), origin, (o) =>
        console.info(`Blocked a request to ${o} during background removal`),
      );
    }
  }
  try {
    return await fn();
  } finally {
    if (--depth === 0) {
      if (saved) g.fetch = saved;
      saved = null;
    }
  }
}
