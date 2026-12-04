// template.yaml is the starter people copy, and the example of every
// setting in use: it must parse, and each setting must differ from
// its default so none is shown only by its absence.

import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseProject } from '../src/project.ts';
import { TIERS } from '../src/roles.ts';

const template = parseProject(
  'template',
  readFileSync(new URL('../template.yaml', import.meta.url), 'utf8'),
);

it('sets every setting', () => {
  expect(template.palette).toBe('corpo');
  expect(template.faces).toHaveLength(2);
  expect(template.monospace).toBe('Space Mono');
  expect(Object.keys(template.static)).toHaveLength(1);
  expect(Object.keys(template.fakeItalic)).toHaveLength(1);
  expect(template.tier).toBe('maximum');
  expect(Object.keys(template.family)).toHaveLength(5);
  expect(Object.keys(template.styles).sort()).toEqual(
    [...TIERS.maximum].sort(),
  );
  expect(Object.keys(template.italic)).toHaveLength(2);
  expect(template.minimumOk).toBe(true);
  expect(template.overrides.numerals).toBe('everywhere');
  expect(template.overrides.bold).toBe(600);
  // Every style shows all its settings, defaults included, and some
  // differ from the default.
  for (const key of ['lineheight', 'letterspacing'] as const) {
    expect(Object.keys(template.overrides[key])).toHaveLength(15);
  }
  expect(template.overrides.lineheight['Body M']).toBe(1.6);
  expect(template.overrides.letterspacing['Display L']).toBe(-0.02);
  expect(template.overrides.muted).toEqual(['Label M', 'Label S']);
});
