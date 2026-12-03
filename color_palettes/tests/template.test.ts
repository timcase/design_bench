// template.yaml is the starter people copy, and the example of every
// setting in use: it must parse, and each setting must differ from
// its default so none is shown only by its absence.

import { describe, expect, it } from 'vitest';
import { DEFAULT_RANGE } from '../src/scale.ts';
import { readPalette } from '../src/brand.ts';

describe('template.yaml', () => {
  const template = readPalette(new URL('../template.yaml', import.meta.url));

  it('sets every setting', () => {
    expect(template.colors.some((c) => c.match)).toBe(true);
    expect(template.colors.some((c) => !c.match)).toBe(true);
    expect(template.range.white).not.toBe(DEFAULT_RANGE.white);
    expect(template.range.black).not.toBe(DEFAULT_RANGE.black);
    expect(template.roles.some((r) => r.fixed)).toBe(true);
    expect(template.categories).toBeDefined();
  });
});
