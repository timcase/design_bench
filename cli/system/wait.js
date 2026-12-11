// Resolves once every stylesheet link has a sheet, loaded or failed,
// or after `ms`, whichever is first. A link that already failed has
// no sheet and will never fire again, so the timeout is what keeps
// the page rendering with whatever CSS did load.
export function stylesheetsSettled(links, ms = 1500) {
  return Promise.all([...links].map((l) => l.sheet ? null
    : new Promise((done) => {
      l.onload = l.onerror = done;
      setTimeout(done, ms);
    })));
}
