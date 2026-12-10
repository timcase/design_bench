import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RATIO_NAMES, STEPS } from '../src/primitives.ts';

test("the steps are spacing's eight layout steps", () => {
  assert.deepEqual(STEPS, ['000', '00', '0', '1', '2', '3', '4', '5']);
});

test("the ratios are imagery's six, as CSS ratios", () => {
  assert.equal(RATIO_NAMES.length, 6);
  assert.deepEqual(
    RATIO_NAMES.find((r) => r.name === 'cinema'),
    { name: 'cinema', ratio: '21 / 9' },
  );
});
