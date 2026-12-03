import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ProjectError, parseProject } from '../src/project.ts';

const parse = (text: string) => parseProject('demo', text);

test('subtle when left out', () => {
  assert.deepEqual(parse(''), { name: 'demo', motion: 'subtle' });
});

test('each motion name', () => {
  for (const m of ['subtle', 'expressive']) {
    assert.equal(parse(`motion: ${m}`).motion, m);
  }
});

test('comments and blank lines are ignored', () => {
  assert.equal(
    parse('# hi\n\nmotion: expressive # fun\n').motion,
    'expressive',
  );
});

test('an unknown motion is an error naming its key', () => {
  assert.throws(
    () => parse('# feel\nmotion: standard'),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.path === 'motion' &&
      /subtle or expressive/.test(e.message),
  );
});

test('an unknown key is an error naming its key', () => {
  assert.throws(
    () => parse('motion: subtle\nspeed: fast'),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.path === 'speed' &&
      /speed/.test(e.message),
  );
});

test('a line without a colon is an error', () => {
  assert.throws(() => parse('motion subtle'), /key: value/);
});
