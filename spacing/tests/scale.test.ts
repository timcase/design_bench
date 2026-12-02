import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Project, TypeScale } from '../src/project.ts';
import { buildScale, fluid, spacingRatio, stepName } from '../src/scale.ts';

const corpoType: TypeScale = {
  mobile: { base: 16, ratio: 1.125 },
  desktop: { base: 16, ratio: 1.2 },
};
const playgroundType: TypeScale = {
  mobile: { base: 16, ratio: 1.25 },
  desktop: { base: 18, ratio: 1.5 },
};
const project = (extra: Partial<Project> = {}): Project => ({
  name: 'x',
  typography: 'x',
  density: { name: 'default', value: 1 },
  ...extra,
});
const close = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-3, `${a} is not close to ${b}`);

test('step names match the typography tokens', () => {
  assert.deepEqual([-2, -1, 0, 1, 5].map(stepName), [
    '000',
    '00',
    '0',
    '1',
    '5',
  ]);
});

test('fluid values clamp between the two screen sizes', () => {
  assert.equal(fluid(16, 16), 'clamp(1rem, 1rem + 0vw, 1rem)');
  assert.equal(
    fluid(16, 18),
    'clamp(1rem, 0.9489rem + 0.2273vw, 1.125rem)',
  );
});

test('a small type ratio is squared', () => {
  close(spacingRatio(1.2, true, undefined).value, 1.44);
  assert.equal(spacingRatio(1.2, true, undefined).source, 'squared');
});

test('a large type ratio is used as it is', () => {
  const r = spacingRatio(1.5, false, undefined);
  assert.equal(r.value, 1.5);
  assert.equal(r.source, 'type');
  assert.equal(r.adjustedFrom, undefined);
});

test('the ratio is kept within 1.3 to 1.6', () => {
  assert.equal(spacingRatio(1.25, false, undefined).value, 1.3);
  assert.equal(spacingRatio(1.25, false, undefined).adjustedFrom, 1.25);
  assert.equal(spacingRatio(1.5, true, undefined).value, 1.6);
  assert.equal(spacingRatio(1.2, true, 2).value, 1.6);
});

test('an override cannot go below the type ratio', () => {
  const r = spacingRatio(1.5, false, 1.4);
  assert.equal(r.value, 1.5);
  assert.equal(r.source, 'override');
  assert.equal(r.adjustedFrom, 1.4);
});

test('corpo squares both ends and raises the phone end to 1.3', () => {
  const s = buildScale(project(), corpoType);
  close(s.ratio.mobile.value, 1.3);
  close(s.ratio.desktop.value, 1.44);
  assert.equal(s.ratio.mobile.source, 'squared');
});

test('playground uses its type ratio, raised to 1.3 on phones', () => {
  const s = buildScale(project(), playgroundType);
  close(s.ratio.mobile.value, 1.3);
  close(s.ratio.desktop.value, 1.5);
});

test('steps 000 and 00 are fixed at an even px midpoint', () => {
  const s = buildScale(project(), corpoType);
  const fixed = s.steps.filter((x) => x.fixed);
  assert.deepEqual(
    fixed.map((x) => [x.name, x.mobile, x.css]),
    [
      ['000', 8, '0.5rem'],
      ['00', 12, '0.75rem'],
    ],
  );
});

test('steps 0 to 5 grow by the ratio at each end', () => {
  const s = buildScale(project(), corpoType);
  const fluidSteps = s.steps.filter((x) => !x.fixed);
  assert.deepEqual(
    fluidSteps.map((x) => x.name),
    ['0', '1', '2', '3', '4', '5'],
  );
  close(fluidSteps[0].desktop, 16);
  close(fluidSteps[2].desktop, 16 * 1.44 ** 2);
  close(fluidSteps[2].mobile, 16 * 1.3 ** 2);
});
