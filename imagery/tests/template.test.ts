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
  assert.deepEqual(template.mediums, [
    'photography',
    'illustration',
    'abstract',
  ]);
  assert.equal(template.treatment, 'duotone');
  assert.deepEqual(template.treatmentColours, ['navy', 'coral']);
  assert.equal(template.pattern, 'contour');
  assert.equal(template.grain, true);
  assert.equal(template.blurPreview, true);
  assert.equal(Object.keys(template.traits.photography).length, 6);
  assert.equal(Object.keys(template.traits.illustration).length, 5);
  assert.ok(template.references.length > 0);
  assert.ok(template.avoid.length > 0);
});
