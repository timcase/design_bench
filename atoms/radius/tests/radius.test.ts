import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ROLES, ROUNDNESS, radiusPx } from '../src/radius.ts';

const at = (r: keyof typeof ROUNDNESS, h: number) =>
  ROLES.map((role) => radiusPx(ROUNDNESS[r][role], h));

test('the 40px examples in radius_decisions.md', () => {
  assert.deepEqual(at('none', 40), [0, 0, 0]);
  assert.deepEqual(at('small', 40), [3, 5, 8]);
  assert.deepEqual(at('medium', 40), [4, 8, 12]);
  assert.deepEqual(at('large', 40), [7, 13, 20]);
  assert.deepEqual(at('full', 40), ['pill', 'pill', 20]);
});

test('the sample projects', () => {
  assert.deepEqual(at('small', 32), [2, 4, 6]);
  assert.deepEqual(at('large', 56), [9, 19, 28]);
});

test('each role is at least as round as the one before', () => {
  for (const shares of Object.values(ROUNDNESS)) {
    const n = (s: number | 'pill') => (s === 'pill' ? Infinity : s);
    assert.ok(n(shares.detail) <= n(shares.control));
    assert.ok(n(shares.container) >= n(shares.control) ||
      shares.control === 'pill');
  }
});
