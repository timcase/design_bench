// The page builds itself after load, so the browser's own scroll
// restoration lands on a half-built page. Keep the place ourselves:
// save it as the page goes, put it back once the page is built.

const KEY = 'design-bench:scroll';
/** A saved place older than this is a visit, not a reload. */
const FRESH_MS = 30_000;

export function keepScroll(win = window, store = sessionStorage,
  now = Date.now) {
  win.history.scrollRestoration = 'manual';
  win.addEventListener('pagehide', () => store.setItem(KEY,
    JSON.stringify({
      path: win.location.pathname, y: win.scrollY, at: now(),
    })));
}

/** Scrolls back to the saved place, unless a hash names one. Returns
 * whether it scrolled. The saved place is used up either way. */
export function restoreScroll(win = window, store = sessionStorage,
  now = Date.now) {
  const text = store.getItem(KEY);
  store.removeItem(KEY);
  if (!text || win.location.hash) return false;
  let saved;
  try {
    saved = JSON.parse(text);
  } catch {
    return false;
  }
  if (saved?.path !== win.location.pathname
    || !(now() - saved.at < FRESH_MS)
    || typeof saved.y !== 'number') return false;
  win.scrollTo(0, saved.y);
  return true;
}
