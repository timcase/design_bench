import { test } from 'node:test';
import assert from 'node:assert/strict';
import { errorText } from '../src/vite-plugin.ts';

test('errorText reads Errors and anything else thrown', () => {
  assert.equal(errorText(new Error('bad scale')), 'bad scale');
  assert.equal(errorText('plain string'), 'plain string');
  assert.equal(errorText(null), 'null');
  assert.equal(errorText(undefined), 'undefined');
  assert.equal(errorText({ message: 'shaped' }), 'shaped');
});
