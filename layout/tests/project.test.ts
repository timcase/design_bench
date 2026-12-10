import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ProjectError, parseProject } from '../src/project.ts';

const parse = (text: string) => parseProject('p', text);

test('an empty file is valid and sets nothing', () => {
  assert.deepEqual(parse(''), { name: 'p' });
});

test('reads all three settings', () => {
  assert.deepEqual(
    parse('sidebar width: 16rem\nswitcher threshold: 40rem\n' +
      'grid min: 12rem'),
    {
      name: 'p',
      sidebarWidth: '16rem',
      switcherThreshold: '40rem',
      gridMin: '12rem',
    },
  );
});

test('accepts common CSS lengths', () => {
  for (const v of ['16rem', '240px', '30ch', '50%', '1.5em']) {
    assert.equal(parse(`grid min: ${v}`).gridMin, v);
  }
});

test('a number without a unit is an error naming its key', () => {
  assert.throws(
    () => parse('grid min: 16'),
    (e: unknown) =>
      e instanceof ProjectError &&
      /^grid min: /.test(e.message) &&
      /CSS length such as 16rem/.test(e.message),
  );
});

test('words and negative lengths are errors', () => {
  assert.throws(() => parse('sidebar width: wide'), ProjectError);
  assert.throws(() => parse('sidebar width: -4rem'), ProjectError);
});

test('an unknown key is an error naming it', () => {
  assert.throws(
    () => parse('gap: 1'),
    (e: unknown) => e instanceof ProjectError && e.path === 'gap',
  );
});
