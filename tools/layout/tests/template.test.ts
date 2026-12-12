// template.yaml is the starter people copy, and shows every setting
// commented out at its default. Unedited, it must read the same as an
// empty file, and it must still mention every setting.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseProject } from '../src/project.ts';

const text = readFileSync(new URL('../template.yaml', import.meta.url), 'utf8');

test('the template mentions every setting', () => {
  for (const key of ['sidebar width', 'switcher threshold', 'grid min']) {
    assert.match(text, new RegExp(`^# ${key}:`, 'm'), key);
  }
});

test('the template unedited sets nothing', () => {
  assert.deepEqual(parseProject('p', text), parseProject('p', ''));
});
