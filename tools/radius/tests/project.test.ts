import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ProjectError, parseProject } from '../src/project.ts';

const parse = (text: string) => parseProject('demo', text);

test('medium roundness when left out', () => {
  assert.deepEqual(parse(''), {
    name: 'demo',
    roundness: 'medium',
  });
});

test('each roundness name', () => {
  for (const r of ['none', 'small', 'medium', 'large', 'full']) {
    assert.equal(parse(`roundness: ${r}`).roundness, r);
  }
});

test('an unknown roundness is an error naming its key', () => {
  assert.throws(
    () => parse('roundness: 8px'),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.path === 'roundness' &&
      /none, small, medium, large or full/.test(e.message),
  );
});

test('comments and blank lines are ignored', () => {
  const p = parse('# hi\n\nroundness: full # round\n');
  assert.equal(p.roundness, 'full');
});

test('sizing: is a removed field', () => {
  assert.throws(() => parse('sizing: corpo'), /is no longer used/);
  assert.throws(
    () => parse('sizing: corpo'),
    new Error(
      'sizing: is no longer used; each project folder has one ' +
        'sizing.yaml, read automatically',
    ),
  );
});

test('an unknown key is an error naming its key', () => {
  assert.throws(
    () => parse('corner: squircle'),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.path === 'corner' &&
      /corner/.test(e.message),
  );
});

test('a line without a colon is an error', () => {
  assert.throws(() => parse('roundness x'), /key: value/);
});
