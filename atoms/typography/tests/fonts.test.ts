import { describe, expect, it } from 'vitest';
import { MissingFontError, faceSlug, readFacts } from '../src/fonts.ts';

const FIXTURES = new URL('./fixtures/', import.meta.url);

describe('faceSlug', () => {
  it('lowercases and hyphenates', () => {
    expect(faceSlug('Space Mono')).toBe('space-mono');
  });
});

describe('readFacts', () => {
  it('reads a variable family with an italic', async () => {
    const f = await readFacts('Inter', FIXTURES);
    expect(f.axes.wght).toEqual({ min: 100, max: 900 });
    expect(f.axes.opsz).toEqual({ min: 14, max: 32 });
    expect(f.italic).not.toBeNull();
    expect(f.features).toContain('tnum');
    expect(f.features).toContain('zero');
    expect(f.features).not.toContain('smcp');
    expect(f.metrics.xWidthAvg).toBe(978);
    expect(f.metrics.xHeight / f.metrics.unitsPerEm).toBeCloseTo(0.546, 3);
  });

  it('reads a static family', async () => {
    const f = await readFacts('Space Mono', FIXTURES);
    expect(f.axes).toEqual({});
    expect(f.statics[400]).toBeDefined();
    expect(f.italic).toBeNull();
  });

  it('tells the user how to fetch a missing family', async () => {
    const run = readFacts('Nonexistent Sans', FIXTURES);
    await expect(run).rejects.toBeInstanceOf(MissingFontError);
    await expect(run).rejects.toThrow(
      'npx design-bench fetch "Nonexistent Sans"',
    );
  });
});
