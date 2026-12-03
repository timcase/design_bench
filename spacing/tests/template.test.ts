// template.yaml is the starter people copy, and the example of every
// setting in use: it must parse, and each setting must differ from
// its default so none is shown only by its absence.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseProject } from '../src/project.ts';

const template = parseProject(
  'template',
  readFileSync(new URL('../template.yaml', import.meta.url), 'utf8'),
);

test('the template sets every setting', () => {
  assert.equal(template.typography, 'corpo');
  assert.equal(template.density.name, 'comfortable');
  assert.equal(template.ratio, 1.44);
  assert.equal(template.ratioMobile, 1.3);
});
