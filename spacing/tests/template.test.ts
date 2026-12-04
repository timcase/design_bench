// template.yaml is the starter people copy, and shows every setting:
// required ones set, optional ones commented out at their defaults.
// Unedited, it must read the same as a file with only the required
// settings, and it must still mention every setting.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseProject } from '../src/project.ts';

const text = readFileSync(new URL('../template.yaml', import.meta.url), 'utf8');

test('the template mentions every setting', () => {
  for (const key of ['typography', 'density', 'ratio', 'ratio mobile']) {
    assert.match(text, new RegExp(`^(# )?${key}:`, 'm'), key);
  }
});

test('the template unedited holds only the required settings', () => {
  assert.deepEqual(
    parseProject('template', text),
    parseProject('template', 'typography: corpo'),
  );
});
