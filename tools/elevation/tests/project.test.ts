import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ProjectError, parseProject } from '../src/project.ts';

const parse = (text: string) => parseProject('demo', text);

test('outlined and down when left out', () => {
  assert.deepEqual(parse(''), {
    name: 'demo',
    depth: 'outlined',
    hardShadows: 'down',
  });
});

test('each depth name', () => {
  for (const d of ['outlined', 'filled', 'soft', 'hard']) {
    assert.equal(parse(`depth: ${d}`).depth, d);
  }
});

test('hard-shadows with depth: hard, in either order', () => {
  assert.equal(
    parse('hard-shadows: diagonal\ndepth: hard').hardShadows,
    'diagonal',
  );
});

test('hard-shadows without depth: hard is an error naming its key', () => {
  assert.throws(
    () => parse('depth: soft\n\nhard-shadows: down'),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.path === 'hard-shadows' &&
      /depth: hard/.test(e.message),
  );
});

test('an unknown depth is an error naming its key', () => {
  assert.throws(
    () => parse('# feel\ndepth: deep'),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.path === 'depth' &&
      /outlined, filled, soft or hard/.test(e.message),
  );
});

test('an unknown hard-shadows value is an error', () => {
  assert.throws(
    () => parse('depth: hard\nhard-shadows: left'),
    /down or diagonal/,
  );
});

test('comments and blank lines are ignored', () => {
  assert.equal(parse('# hi\n\ndepth: filled # calm\n').depth, 'filled');
});

test('an unknown key is an error naming its key', () => {
  assert.throws(
    () => parse('depth: soft\nstrength: dramatic'),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.path === 'strength' &&
      /strength/.test(e.message),
  );
});

test('a line without a colon is an error', () => {
  assert.throws(() => parse('depth soft'), /key: value/);
});
