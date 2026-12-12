// template.yaml is the starter people copy, and shows every setting:
// it must parse, and each setting must be at its default or empty, so
// a copy left unedited is the same as an empty file.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TRAITS } from '../src/imagery.ts';
import { parseProject } from '../src/project.ts';

const text = readFileSync(new URL('../template.yaml', import.meta.url), 'utf8');

test('the template shows every setting', () => {
  for (const key of [
    'photography:',
    'illustration:',
    'abstract:',
    'treatment:',
    'pattern:',
    'grain:',
    'blur preview:',
    'references:',
    'avoid:',
  ]) {
    assert.match(text, new RegExp(`^ *${key}`, 'm'), key);
  }
  for (const traits of Object.values(TRAITS)) {
    for (const trait of Object.keys(traits)) {
      assert.match(text, new RegExp(`^  ${trait}:`, 'm'), trait);
    }
  }
});

test('the template unedited is the same as an empty file', () => {
  assert.deepEqual(
    parseProject('template', text),
    parseProject('template', ''),
  );
});
