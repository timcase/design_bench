import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tokensCss } from '../src/css.ts';
import type { Project } from '../src/project.ts';
import { buildScale } from '../src/scale.ts';

const project: Project = {
  name: 'corpo',
  typography: 'corpo',
  density: { name: 'compact', value: 0.8 },
};
const css = tokensCss(
  project,
  buildScale(project, {
    mobile: { base: 16, ratio: 1.125 },
    desktop: { base: 16, ratio: 1.2 },
  }),
);

test('sets the project density on :root', () => {
  assert.match(css, /\/\* density: compact \*\/\n  --density: 0\.8;/);
});

test('writes every raw step and the detail values', () => {
  for (const n of ['000', '00', '0', '1', '2', '3', '4', '5']) {
    assert.match(css, new RegExp(`--space-${n}-raw: `));
  }
  assert.match(css, /--space-000-raw: 0\.5rem;/);
  assert.match(css, /--space-detail-1: 0\.125rem;/);
  assert.match(css, /--space-detail-3: 0\.5rem;/);
});

test('fluid steps use vw like the typography tokens', () => {
  assert.match(css, /--space-0-raw: clamp\(1rem, 1rem \+ 0vw, 1rem\);/);
  assert.match(css, /--space-1-raw: clamp\([^)]*vw[^)]*\);/);
});

test('usable steps are declared on :root and [data-density]', () => {
  assert.match(css, /:root,\n\[data-density\] \{/);
  assert.match(
    css,
    /--space-1: calc\(var\(--space-1-raw\) \* var\(--density\)\);/,
  );
  assert.match(css, /--space-00: round\(nearest,/);
});

test('writes the density presets', () => {
  assert.match(css, /\[data-density="compact"\] \{ --density: 0\.8; \}/);
  assert.match(css, /\[data-density="spacious"\] \{ --density: 1\.4; \}/);
});

test('detail values are not multiplied by density', () => {
  assert.doesNotMatch(css, /--space-detail-\d+: calc/);
});

test('keeps lines to 80 characters', () => {
  const long = css.split('\n').filter((l) => l.length > 80);
  assert.deepEqual(long, []);
});
