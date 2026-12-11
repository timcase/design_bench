import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseProject, parseTypeScale } from '../src/project.ts';

test('reads density and ratio overrides', () => {
  const p = parseProject(
    'demo',
    [
      '# a comment',
      'density: compact',
      'ratio: 1.45',
      'ratio mobile: 1.35  # trailing comment',
    ].join('\n'),
  );
  assert.deepEqual(p.density, { name: 'compact', value: 0.8 });
  assert.equal(p.ratio, 1.45);
  assert.equal(p.ratioMobile, 1.35);
});

test('density defaults to the default preset', () => {
  const p = parseProject('demo', '');
  assert.deepEqual(p.density, { name: 'default', value: 1 });
  assert.equal(p.ratio, undefined);
});

test('density can be a number within range', () => {
  const p = parseProject('demo', 'density: 1.1');
  assert.deepEqual(p.density, { name: 'custom', value: 1.1 });
  assert.throws(
    () => parseProject('demo', 'density: 2'),
    /density: must be a preset/,
  );
});

test('typography: is a removed field', () => {
  assert.throws(
    () => parseProject('x', 'typography: corpo'),
    /is no longer used/,
  );
  assert.throws(
    () => parseProject('x', 'typography: corpo'),
    new Error(
      'typography: is no longer used; each project folder has one ' +
        'typography.yaml, read automatically',
    ),
  );
});

test('unknown keys and bad numbers are errors naming their key', () => {
  assert.throws(
    () => parseProject('demo', 'gap: 4'),
    /gap: unknown key/,
  );
  assert.throws(
    () => parseProject('demo', 'ratio: big'),
    /ratio: "big" is not a number/,
  );
  assert.throws(
    () => parseProject('demo', 'ratio: 0.9'),
    /ratio: must be greater than 1/,
  );
});

test('reads the two scale lines from a typography project', () => {
  const t = parseTypeScale(
    [
      'faces:',
      '  Inter:',
      '    fallback: neo-grotesque',
      'scale: 18px 1.5',
      'scale mobile: "16px 1.25"',
      'styles:',
      '  Body M:',
      '    step: 0',
      '    weight: 400',
      '  Label M:',
      '    step: 0',
      '    weight: 500',
      '    muted: yes',
    ].join('\n'),
  );
  assert.deepEqual(t, {
    desktop: { base: 18, ratio: 1.5 },
    mobile: { base: 16, ratio: 1.25 },
  });
  assert.throws(
    () => parseTypeScale('scale: 16px 1.2'),
    /needs "scale:" and "scale mobile:"/,
  );
});
