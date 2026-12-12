import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  contrast,
  mix,
  scrimAlpha,
  scrimPercent,
} from '../src/contrast.ts';

const near = (a: number, b: number, d: number) =>
  assert.ok(Math.abs(a - b) <= d, `${a} is not within ${d} of ${b}`);

test('black on white is 21:1', () => {
  near(contrast('#ffffff', '#000000'), 21, 0.01);
});

test('mix takes a share of the second colour', () => {
  assert.equal(mix('#ffffff', '#000000', 0), '#ffffff');
  assert.equal(mix('#ffffff', '#000000', 1), '#000000');
  assert.equal(mix('#ffffff', '#000000', 0.5), '#808080');
});

test('scrim needed over a pure white pixel', () => {
  near(scrimAlpha('#ffffff', '#000000', 4.5), 0.54, 0.01);
  near(scrimAlpha('#ffffff', '#000000', 3), 0.42, 0.01);
});

test('scrim percent rounds up to a multiple of 5', () => {
  assert.equal(scrimPercent('#ffffff', '#000000'), 55);
});

test('a lighter black needs a stronger scrim', () => {
  assert.ok(scrimPercent('#ffffff', '#333333') > 55);
});
