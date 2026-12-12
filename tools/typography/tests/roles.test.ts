import { describe, expect, it } from 'vitest';
import {
  FAMILY_LINE_HEIGHT,
  TIERS,
  familyOf,
  styleSlug,
} from '../src/roles.ts';

describe('tiers', () => {
  it('has 15, 9 and 5 styles', () => {
    expect(TIERS.maximum).toHaveLength(15);
    expect(TIERS.default).toHaveLength(9);
    expect(TIERS.minimum).toHaveLength(5);
  });

  it('defines minimum as the five starter styles', () => {
    expect([...TIERS.minimum].sort()).toEqual(
      ['Body M', 'Body S', 'Headline L', 'Headline M', 'Label M'],
    );
  });

  it('nests minimum in default in maximum', () => {
    for (const s of TIERS.minimum) expect(TIERS.default).toContain(s);
    for (const s of TIERS.default) expect(TIERS.maximum).toContain(s);
  });

  it('leaves Title, Display S, Body L and Label L out of default', () => {
    expect(TIERS.default.some((s) => familyOf(s) === 'Title')).toBe(false);
    for (const s of ['Display S', 'Body L', 'Label L'] as const) {
      expect(TIERS.default).not.toContain(s);
    }
  });
});

describe('styles', () => {
  it('gives each family its line height', () => {
    expect(FAMILY_LINE_HEIGHT.Display).toBe(1.1);
    expect(FAMILY_LINE_HEIGHT.Body).toBe(1.5);
  });

  it('turns a style name into a slug', () => {
    expect(styleSlug('Headline M')).toBe('headline-m');
  });
});
