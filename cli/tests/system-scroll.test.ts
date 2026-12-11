import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepScroll, restoreScroll } from '../system/scroll.js';

/** Just enough of window and sessionStorage. */
function fakes(path = '/system/', hash = '') {
  const items = new Map<string, string>();
  const store = {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => { items.set(k, v); },
    removeItem: (k: string) => { items.delete(k); },
  };
  const handlers: Record<string, () => void> = {};
  const win = {
    scrollY: 0,
    scrolledTo: undefined as number | undefined,
    location: { pathname: path, hash },
    history: { scrollRestoration: 'auto' },
    addEventListener: (e: string, f: () => void) => { handlers[e] = f; },
    scrollTo(_x: number, y: number) { this.scrolledTo = y; },
  };
  return { store, win, items, hide: () => handlers.pagehide() };
}

test('a reload comes back to where the page was', () => {
  const a = fakes();
  keepScroll(a.win, a.store, () => 1000);
  assert.equal(a.win.history.scrollRestoration, 'manual');
  a.win.scrollY = 3000;
  a.hide();
  const b = fakes();
  b.items.set(...[...a.items][0]);
  assert.equal(restoreScroll(b.win, b.store, () => 2000), true);
  assert.equal(b.win.scrolledTo, 3000);
  assert.equal(b.items.size, 0);
});

test('a hash wins over the saved place', () => {
  const a = fakes();
  keepScroll(a.win, a.store, () => 0);
  a.win.scrollY = 500;
  a.hide();
  const b = fakes('/system/', '#color');
  b.items.set(...[...a.items][0]);
  assert.equal(restoreScroll(b.win, b.store, () => 0), false);
  assert.equal(b.win.scrolledTo, undefined);
  assert.equal(b.items.size, 0);
});

test('another page or a stale place is not restored', () => {
  const a = fakes('/other/');
  keepScroll(a.win, a.store, () => 0);
  a.win.scrollY = 500;
  a.hide();
  const b = fakes();
  b.items.set(...[...a.items][0]);
  assert.equal(restoreScroll(b.win, b.store, () => 0), false);
  const c = fakes();
  keepScroll(c.win, c.store, () => 0);
  c.win.scrollY = 500;
  c.hide();
  assert.equal(restoreScroll(c.win, c.store, () => 60_000), false);
  assert.equal(c.win.scrolledTo, undefined);
});

test('nothing saved, or junk saved, does nothing', () => {
  const a = fakes();
  assert.equal(restoreScroll(a.win, a.store), false);
  a.store.setItem('design-bench:scroll', '{not json');
  assert.equal(restoreScroll(a.win, a.store), false);
  assert.equal(a.win.scrolledTo, undefined);
});
