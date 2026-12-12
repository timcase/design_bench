import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyProject, exampleProject } from './fixture.ts';
import { darkestBrand, readPalette } from '../src/palette.ts';

const dir = (name: string) => exampleProject(name).configDir;

test('corpo brand colours in file order', () => {
  const p = readPalette(dir('corpo'));
  assert.deepEqual(
    p.brand.map((b) => b.name),
    ['navy', 'denim', 'fog', 'mist'],
  );
  assert.equal(p.primary, 'denim');
});

test('darkest brand colour is the one at the highest step', () => {
  assert.equal(darkestBrand(readPalette(dir('corpo'))), 'navy');
  assert.equal(darkestBrand(readPalette(dir('playground'))), 'violet');
  assert.equal(readPalette(dir('automotive_blog')).primary, 'copper');
});

test('resolves plain values', () => {
  const p = readPalette(dir('corpo'));
  assert.equal(p.resolve('--color-black', 'light'), '#000000');
  assert.equal(p.resolve('--color-denim-55', 'dark'), '#446f94');
});

test('resolves semantic tokens per mode', () => {
  const p = readPalette(dir('corpo'));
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

test('a missing palette says to build color', () => {
  assert.throws(
    () => readPalette(emptyProject().configDir),
    /no palette: build color first/,
  );
});
