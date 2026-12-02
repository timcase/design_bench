import { describe, expect, it } from 'vitest';
import {
  emptyFilters,
  filterCatalog,
  type CatalogFilters,
} from '../src/catalog/search';

const ids = (text: string, f: Partial<CatalogFilters> = {}) =>
  filterCatalog({ text, filters: { ...emptyFilters(), ...f } }).map(
    (a) => a.id,
  );

describe('search', () => {
  it('returns everything for an empty query', () => {
    expect(ids('')).toHaveLength(28);
  });

  it('matches names, descriptions and tags, case-insensitively', () => {
    expect(ids('japandi')).toEqual(['japandi']);
    expect(ids('TERRACOTTA')).toEqual(['warm']);
    expect(ids('neon')).toEqual(
      expect.arrayContaining(['synthwave', 'cyberpunk']),
    );
  });

  it('matches characteristic terms in source and plain language', () => {
    const extreme = ids('extreme contrast');
    expect(extreme.sort()).toEqual(
      ['bold', 'cyberpunk', 'neobrutalist', 'synthwave'].sort(),
    );
    expect(ids('spectral')).toEqual(['iridescent']);
    expect(ids('achromatic')).toContain('minimalist');
  });

  it('requires every token to match', () => {
    expect(ids('gold dark')).toEqual(
      expect.arrayContaining(['luxury', 'artdeco']),
    );
    expect(ids('gold pastel')).toEqual([]);
  });
});

describe('filters', () => {
  it('filters by family', () => {
    expect(ids('', { families: ['playful'] })).toEqual([
      'playful',
      'pastel',
      'pop',
      'bold',
    ]);
  });

  it('matches any value inside a profile range', () => {
    // Corporate is "Low–medium" chroma: both Low and Medium select it.
    expect(ids('', { chroma: ['low'] })).toContain('corporate');
    expect(ids('', { chroma: ['medium'] })).toContain('corporate');
    expect(ids('', { chroma: ['very-high'] })).not.toContain('corporate');
    // "Light–mixed" lightness matches Light and Mixed but not Dark.
    expect(ids('', { lightness: ['mixed'] })).toContain('corporate');
    expect(ids('', { lightness: ['dark'] })).not.toContain('corporate');
  });

  it('ORs values within a group and ANDs across groups', () => {
    const coolOrWarm = ids('', { temperature: ['cool', 'warm'] });
    const cool = ids('', { temperature: ['cool'] });
    const warm = ids('', { temperature: ['warm'] });
    expect(coolOrWarm.length).toBe(new Set([...cool, ...warm]).size);

    const combined = ids('', {
      temperature: ['cool'],
      lightness: ['dark'],
      chroma: ['high'],
    });
    expect(combined).toEqual(['hightech']);
  });

  it('maps descriptive hue terms to base hue families', () => {
    // "gold" is yellow; Luxury has Gold, jewel tones.
    expect(ids('', { hueFamily: ['yellow'] })).toContain('luxury');
    // Multicolor profiles match every hue family.
    expect(ids('', { hueFamily: ['cyan'] })).toContain('pop');
    expect(ids('', { hueFamily: ['neutral'] })).toEqual(
      expect.arrayContaining(['minimalist', 'industrial', 'understated']),
    );
  });

  it('combines search text with filters', () => {
    expect(ids('retro', { families: ['historical'] }).sort()).toEqual(
      ['midcentury', 'synthwave'].sort(),
    );
    expect(ids('retro', { contrast: ['extreme'] })).toEqual(['synthwave']);
  });
});
