import { describe, expect, it } from 'vitest';
import { fluidSize, stepName } from '../src/scale.ts';

const corpo = {
  mobile: { base: 16, ratio: 1.125 },
  desk: { base: 16, ratio: 1.2 },
};
const eco = {
  mobile: { base: 16, ratio: 1.25 },
  desk: { base: 18, ratio: 1.5 },
};
const auto = {
  mobile: { base: 16, ratio: 1.25 },
  desk: { base: 18, ratio: 1.333 },
};

describe('fluidSize', () => {
  it('writes a step that shrinks toward desktop', () => {
    expect(fluidSize(corpo.mobile, corpo.desk, -2).css).toBe(
      'clamp(0.6944rem, 0.8293rem - 0.174vw, 0.7901rem)',
    );
  });

  it('writes a flat step', () => {
    expect(fluidSize(corpo.mobile, corpo.desk, 0).css).toBe(
      'clamp(1rem, 1rem + 0vw, 1rem)',
    );
  });

  it('writes a growing step and its ends', () => {
    const s = fluidSize(eco.mobile, eco.desk, 5);
    expect(s.css).toBe('clamp(3.0518rem, 0.8054rem + 9.984vw, 8.543rem)');
    expect(s.desktop).toBeCloseTo(136.69, 2);
    expect(s.mobile).toBeCloseTo(48.83, 2);
  });

  it('writes eco step -1', () => {
    expect(fluidSize(eco.mobile, eco.desk, -1).css).toBe(
      'clamp(0.75rem, 0.8205rem - 0.0909vw, 0.8rem)',
    );
  });

  it('writes automotive step -2', () => {
    expect(fluidSize(auto.mobile, auto.desk, -2).css).toBe(
      'clamp(0.6331rem, 0.6428rem - 0.0125vw, 0.64rem)',
    );
  });
});

describe('stepName', () => {
  it('names steps below the base with zeros', () => {
    expect(stepName(-2)).toBe('000');
    expect(stepName(-1)).toBe('00');
    expect(stepName(0)).toBe('0');
    expect(stepName(3)).toBe('3');
  });
});
