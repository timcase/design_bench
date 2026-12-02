import { describe, expect, it } from 'vitest';
import { adjust, fallbacksFor } from '../src/fallbacks.ts';
import { STACKS } from '../src/stacks.ts';
import type { Metrics } from '../src/fonts.ts';

const INTER: Metrics = {
  unitsPerEm: 2048,
  ascent: 1984,
  descent: -494,
  lineGap: 0,
  xHeight: 1118,
  xWidthAvg: 978,
};
const ROBOTO: Metrics = {
  unitsPerEm: 2048,
  ascent: 1900,
  descent: -500,
  lineGap: 0,
  xHeight: 1082,
  xWidthAvg: 911,
};

describe('adjust', () => {
  it('matches Roboto to Inter', () => {
    expect(adjust(INTER, ROBOTO)).toEqual({
      sizeAdjust: 107.35,
      ascent: 90.24,
      descent: 22.47,
      lineGap: 0,
    });
  });
});

describe('STACKS', () => {
  it('has all fifteen categories without generic keywords', () => {
    expect(Object.keys(STACKS)).toHaveLength(15);
    expect(STACKS['rounded-sans'].fonts).not.toContain('ui-rounded');
    expect(STACKS['neo-grotesque'].generic).toBe('sans-serif');
  });
});

describe('fallbacksFor', () => {
  it('adjusts the fonts Capsize knows and drops the rest', () => {
    const r = fallbacksFor('Inter', 'neo-grotesque', INTER);
    const arial = r.faces.find((f) => f.name === 'Inter Fallback Arial');
    expect(arial?.local).toEqual(expect.arrayContaining(['Arial', 'ArialMT']));
    expect(r.dropped).toEqual(
      expect.arrayContaining(['Arial Nova', 'Nimbus Sans']),
    );
    expect(r.stack[0]).toBe('Inter');
    expect(r.stack.at(-1)).toBe('sans-serif');
  });

  it('never uses the face as its own fallback', () => {
    const r = fallbacksFor('Inter', 'neo-grotesque', INTER);
    expect(r.faces.map((f) => f.name)).not.toContain('Inter Fallback Inter');
    expect(r.dropped).not.toContain('Inter');
  });

  it('falls back to the generic when nothing can be adjusted', () => {
    const r = fallbacksFor('Roboto Slab', 'slab-serif', INTER);
    expect(r.faces).toEqual([]);
    expect(r.stack).toEqual(['Roboto Slab', 'serif']);
    expect(r.dropped.length).toBeGreaterThan(0);
  });
});
