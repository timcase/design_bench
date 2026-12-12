import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ProjectError, parseProject } from '../src/project.ts';

const parse = (text: string) => parseProject('demo', text);

test('thin lines when left out', () => {
  assert.deepEqual(parse(''), { name: 'demo', lines: 'thin' });
});

test('each lines name', () => {
  for (const l of ['thin', 'bold', 'heavy']) {
    assert.equal(parse(`lines: ${l}`).lines, l);
  }
});

test('an unknown lines value is an error naming its key', () => {
  assert.throws(
    () => parse('# weight\n\nlines: 2px'),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.path === 'lines' &&
      /thin, bold or heavy/.test(e.message),
  );
});

test('comments and blank lines are ignored', () => {
  assert.equal(parse('# hi\n\nlines: bold # chunky\n').lines, 'bold');
});

test('an unknown key is an error naming its key', () => {
  assert.throws(
    () => parse('lines: bold\nstyle: dashed'),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.path === 'style' &&
      /style/.test(e.message),
  );
});

test('a line without a colon is an error', () => {
  assert.throws(() => parse('lines bold'), /key: value/);
});
