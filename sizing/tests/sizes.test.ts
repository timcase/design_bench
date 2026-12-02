import assert from 'node:assert/strict';
import { test } from 'node:test';
import { controlHeight, fluid } from '../src/sizes.ts';

test('fixed text gives a fixed control height', () => {
  const h = controlHeight(32, { mobile: 16, desktop: 16 });
  assert.deepEqual(h, { mobile: 32, desktop: 32, css: '2rem' });
});

test('growing text grows the control height by the same proportion', () => {
  const h = controlHeight(56, { mobile: 16, desktop: 18 });
  assert.equal(h.mobile, 56);
  assert.equal(h.desktop, 63);
  assert.equal(h.css, fluid(56, 63));
});

test('fluid runs from 360px to 1240px screens', () => {
  // 56px at 360, 63px at 1240: slope 7/880 px per px of screen.
  assert.equal(
    fluid(56, 63),
    'clamp(3.5rem, 3.321rem + 0.7955vw, 3.9375rem)',
  );
});
