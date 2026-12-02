import assert from 'node:assert/strict';
import { test } from 'node:test';
import { darkestBrand, readPalette } from '../src/palette.ts';

const DIR = new URL('../../color_palettes/', import.meta.url);

test('corpo brand colours in file order', () => {
  const p = readPalette('corpo', DIR);
  assert.deepEqual(
    p.brand.map((b) => b.name),
    ['navy', 'denim', 'fog', 'mist'],
  );
  assert.equal(p.primary, 'denim');
});

test('darkest brand colour is the one at the highest step', () => {
  assert.equal(darkestBrand(readPalette('corpo', DIR)), 'navy');
  assert.equal(darkestBrand(readPalette('playground', DIR)), 'violet');
  assert.equal(readPalette('automotive_blog', DIR).primary, 'copper');
});

test('resolves plain values', () => {
  const p = readPalette('corpo', DIR);
  assert.equal(p.resolve('--color-black', 'light'), '#000000');
  assert.equal(p.resolve('--color-denim-55', 'dark'), '#446f94');
});

test('resolves semantic tokens per mode', () => {
  const p = readPalette('corpo', DIR);
  assert.equal(
    p.resolve('--text', 'light'),
    p.resolve('--color-neutral-90', 'light'),
  );
  assert.equal(
    p.resolve('--text', 'dark'),
    p.resolve('--color-neutral-5', 'dark'),
  );
  assert.match(p.resolve('--background', 'dark'), /^#[0-9a-f]{6}$/);
});

test('a missing palette names itself', () => {
  assert.throws(() => readPalette('nope', DIR), /no palette nope/);
});
