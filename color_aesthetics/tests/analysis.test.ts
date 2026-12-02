// Measurement and placement behavior on hand-built inputs, independent
// of the generator.

import { describe, expect, it } from 'vitest';
import {
  analyzeComposition,
  classifyHarmony,
  clusterColors,
  inferRoles,
  type HueCluster,
} from '../src/color/analyze';
import {
  isFunctionallyNeutral,
  perceptualClass,
} from '../src/color/neutrality';
import { feasibleBand, isLightHueShade, place } from '../src/color/placement';
import { cusp, hexToOklch, relativeChroma } from '../src/color/space';
import { defaultComposition } from '../src/data/normalizedProfiles';
import { familiesOf } from '../src/model/hues';

const ok = hexToOklch;
const clusters = (hs: number[]): HueCluster[] =>
  clusterColors(hs.map((h) => ({ c: { l: 0.6, c: 0.15, h }, weight: 1 })));

describe('perceptual neutrality (intrinsic)', () => {
  it('separates grays, tinted grays and colors', () => {
    expect(perceptualClass(ok('#808080'))).toBe('neutral');
    expect(perceptualClass(ok('#F7F5F0'))).toBe('neutral');
    expect(perceptualClass(ok('#A8A295'))).toBe('neutral'); // warm gray
    expect(perceptualClass(ok('#677F89'))).toBe('tinted'); // slate
    expect(perceptualClass(ok('#142C48'))).toBe('chromatic'); // navy
    expect(perceptualClass(ok('#F6B8D1'))).toBe('chromatic'); // pastel
    expect(perceptualClass(ok('#FF3366'))).toBe('chromatic');
  });
});

describe('functional neutrality (role in context)', () => {
  const navy = ok('#142C48');
  it('treats navy text beside neon as part of the neutral field', () => {
    expect(isFunctionallyNeutral('foreground', navy, 0.25)).toBe(true);
  });
  it('treats navy as a color in an all-muted palette', () => {
    expect(isFunctionallyNeutral('foreground', navy, 0.07)).toBe(false);
  });
  it('treats a gray accent as neutral but a vivid canvas as color', () => {
    expect(isFunctionallyNeutral('accent', ok('#898C8A'), 0.2)).toBe(true);
    expect(isFunctionallyNeutral('canvas', ok('#FFCF00'), 0.18)).toBe(false);
  });
  it('judges a tinted accent by context, a tinted surface not', () => {
    const slate = ok('#677F89');
    expect(isFunctionallyNeutral('surface', slate, 0.035)).toBe(true);
    expect(isFunctionallyNeutral('accent', slate, 0.035)).toBe(false);
    expect(isFunctionallyNeutral('accent', slate, 0.2)).toBe(true);
  });
});

describe('hue families and clusters', () => {
  it('lets boundary hues belong to both neighbors', () => {
    expect(familiesOf(225)).toEqual(expect.arrayContaining(['cyan', 'blue']));
    expect(familiesOf(14)).toEqual(expect.arrayContaining(['red', 'pink']));
    expect(familiesOf(258)).toEqual(['blue']);
  });

  it('clusters across the 0°/360° seam', () => {
    expect(clusters([355, 5, 180])).toHaveLength(2);
  });

  it('keeps tonal steps of one hue in one cluster', () => {
    const corporate = ['#142C48', '#355B7C', '#91A9B9'].map((hex) => ({
      c: ok(hex),
      weight: 1,
    }));
    expect(clusterColors(corporate)).toHaveLength(1);
  });

  it('ignores perceptually neutral colors', () => {
    const items = ['#808080', '#F7F7F5', '#E53935'].map((hex) => ({
      c: ok(hex),
      weight: 1,
    }));
    expect(clusterColors(items)).toHaveLength(1);
  });
});

describe('harmony classification', () => {
  it('recognizes each relationship', () => {
    expect(classifyHarmony([])).toBe('achromatic');
    expect(classifyHarmony(clusters([250]))).toBe('monochromatic');
    expect(classifyHarmony(clusters([200, 240]))).toBe('analogous');
    expect(classifyHarmony(clusters([30, 210]))).toBe('complementary');
    expect(classifyHarmony(clusters([30, 210, 240]))).toBe('complementary');
    expect(classifyHarmony(clusters([145, 265, 25]))).toBe('triadic');
    expect(classifyHarmony(clusters([200, 245, 290, 335]))).toBe('spectral');
    expect(classifyHarmony(clusters([29, 98, 258]))).toBe('primary');
    expect(classifyHarmony(clusters([30, 130]))).toBe('mixed');
  });
});

describe('composition measurement', () => {
  const swiss = {
    roles: inferRoles(['#FFFFFF', '#111111', '#E53935', '#F2D335']),
    weights: defaultComposition,
  };

  it('infers canvas and foreground for a reference palette', () => {
    expect(swiss.roles.canvas).toBe('#FFFFFF');
    expect(swiss.roles.foreground).toBe('#111111');
  });

  it('measures lightness from canvas and tones separately', () => {
    const japandi = analyzeComposition({
      roles: inferRoles(['#EDE7DA', '#B9B2A2', '#7B8877', '#414D43']),
      weights: defaultComposition,
    });
    expect(japandi.canvasPolarity).toBe('light');
    expect(japandi.lightness).toBe('medium');
  });

  it('weights neutral dominance by usage, not swatch count', () => {
    const m = analyzeComposition(swiss);
    // Canvas, surface (shares canvas) and foreground are neutral: 70%.
    expect(m.neutralShare).toBeCloseTo(0.7, 5);
    expect(m.neutralDominance).toBe('high');
  });

  it('separates field temperature from chromatic temperature', () => {
    const m = analyzeComposition(swiss);
    expect(m.fieldTemperature).toBe('neutral');
    expect(m.chromaticTemperature).toBe('warm');
  });
});

describe('gamut-aware placement', () => {
  it('finds a band that contains the cusp', () => {
    for (const h of [29, 98, 145, 258, 330]) {
      const cp = cusp(h);
      const band = feasibleBand(h, cp.c * 0.5)!;
      expect(band[0]).toBeLessThanOrEqual(cp.l);
      expect(band[1]).toBeGreaterThanOrEqual(cp.l);
    }
  });

  it('never makes olive from yellow under the clear treatment', () => {
    for (const tone of [0.3, 0.5, 0.7, 0.9]) {
      for (const r of [0.2, 0.4, 0.7]) {
        const p = place({
          h: 98,
          relChroma: r,
          treatment: 'clear',
          toneTarget: tone,
        });
        expect(isLightHueShade(p.color, relativeChroma(p.color))).toBe(false);
      }
    }
  });

  it('allows olive from yellow under the earthy treatment', () => {
    const p = place({
      h: 98,
      relChroma: 0.35,
      treatment: 'earthy',
      toneTarget: 0.45,
    });
    expect(isLightHueShade(p.color, relativeChroma(p.color))).toBe(true);
  });

  it('honors hue-term lightness limits by lowering chroma', () => {
    const p = place({
      h: 258,
      relChroma: 0.5,
      treatment: 'deep',
      lightnessMax: 0.4,
    });
    expect(p.color.l).toBeLessThanOrEqual(0.401);
  });
});
