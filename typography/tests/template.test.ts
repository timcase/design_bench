// template.yaml is the starter people copy, and shows every setting:
// it must parse, and each style must list its settings at their
// defaults, so what you leave unedited changes nothing.

import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseProject } from '../src/project.ts';
import { FAMILY_LINE_HEIGHT, TIERS, familyOf } from '../src/roles.ts';

const text = readFileSync(new URL('../template.yaml', import.meta.url), 'utf8');
const template = parseProject('template', text);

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
  // numerals and bold are commented out at their defaults.
  expect(template.overrides.numerals).toBeUndefined();
  expect(template.overrides.bold).toBeUndefined();
  for (const key of ['numerals', 'bold']) {
    expect(text).toMatch(new RegExp(`^# ${key}:`, 'm'));
  }
  // Every style lists its optional settings, at their defaults.
  for (const name of TIERS.maximum) {
    expect(template.overrides.lineheight[name]).toBe(
      FAMILY_LINE_HEIGHT[familyOf(name)],
    );
    expect(template.overrides.letterspacing[name]).toBe(0);
  }
  expect(template.overrides.muted).toEqual([]);
});
