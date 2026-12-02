// Characteristic compliance (evaluation category A).
//
// Each characteristic value has a test against a Measurement, following
// the version-2 definitions in docs/generation.md. Tests may overlap
// (one measured palette can satisfy both Light and Mixed lightness).
//   match       satisfies the value this candidate targeted
//   in-profile  satisfies another value the profile accepts
//   off         satisfies no accepted value
//
// These checks share definitions with the generator. Passing them shows
// internal consistency, not aesthetic quality.

import type { Measurement } from '../color/analyze';
import { arcFor } from '../model/hues';
import { labelFor } from '../model/scales';
import type {
  BaseHue,
  CharacteristicKey,
  GenerationProfile,
  HueHarmony,
} from '../model/types';
import type {
  Conformance,
  ConformanceStatus,
  GenerationSettings,
  ResolvedCharacteristics,
} from './types';

type Test = (value: string, m: Measurement) => boolean;

const tests: Partial<Record<CharacteristicKey, Test>> = {
  temperature: (v, m) => {
    if (v === 'mixed') return m.chromaticTemperature === 'mixed';
    if (v === 'neutral') return m.fieldTemperature === 'neutral';
    const opposite = v === 'warm' ? 'cool' : 'warm';
    return (
      m.temperature === v ||
      (m.fieldTemperature === v && m.chromaticTemperature !== opposite)
    );
  },
  chroma: (v, m) => m.chroma === v,
  lightness: (v, m) => {
    if (v === 'light') return m.canvasPolarity === 'light' && m.toneL >= 0.6;
    if (v === 'dark') return m.canvasPolarity === 'dark';
    if (v === 'medium') return m.toneL >= 0.4 && m.toneL <= 0.75;
    return m.canvasPolarity !== 'medium';
  },
  contrast: (v, m) => m.contrast === v,
  hueDiversity: (v, m) => {
    const n = m.hueClusters.length;
    if (v === 'monochromatic') return n <= 1;
    if (v === 'limited') return n <= 2;
    return n >= 3;
  },
  hueHarmony: (v, m) =>
    harmonyEquivalents[v as HueHarmony].includes(m.hueHarmony),
  neutralDominance: (v, m) => m.neutralDominance === v,
  accentStrategy: (v, m) => m.accentStrategy === v,
};

/** What the analyzer may report for each intended harmony. */
export const harmonyEquivalents: Record<HueHarmony, HueHarmony[]> = {
  achromatic: ['achromatic', 'monochromatic'],
  monochromatic: ['monochromatic', 'achromatic'],
  analogous: ['analogous', 'monochromatic'],
  spectral: ['spectral', 'analogous'],
  complementary: ['complementary'],
  triadic: ['triadic', 'primary'],
  primary: ['primary', 'triadic'],
  // "Mixed" chooses hues by family rather than geometry, so any
  // arrangement of two or more hues satisfies it.
  mixed: [
    'mixed',
    'analogous',
    'complementary',
    'triadic',
    'primary',
    'spectral',
  ],
};

export function measuredText(key: CharacteristicKey, m: Measurement): string {
  switch (key) {
    case 'temperature':
      return (
        `${labelFor('temperature', m.temperature)} (field ` +
        `${m.fieldTemperature}, colors ${m.chromaticTemperature})`
      );
    case 'lightness':
      return `${m.canvasPolarity} canvas, tone ${m.toneL.toFixed(2)}`;
    case 'hueDiversity':
      return `${m.hueClusters.length} hue cluster(s)`;
    case 'neutralDominance':
      return `${Math.round(m.neutralShare * 100)}% neutral use`;
    case 'hueFamily':
      return m.hueClusters.length
        ? m.hueClusters.map((c) => c.families.join('/')).join(', ')
        : 'none';
    default:
      return labelFor(key, (m as unknown as Record<string, string>)[key]);
  }
}

export function checkConformance(
  profile: GenerationProfile,
  settings: GenerationSettings,
  r: ResolvedCharacteristics,
  m: Measurement,
): Conformance[] {
  const out: Conformance[] = [];
  const keys: CharacteristicKey[] = [
    'temperature',
    'chroma',
    'lightness',
    'contrast',
    'hueFamily',
    'hueDiversity',
    'hueHarmony',
    'neutralDominance',
    'accentStrategy',
  ];
  for (const key of keys) {
    if (key === 'hueFamily') {
      const allowed = new Set<BaseHue>(profile.hueFamily.hues);
      if (settings.dominantHue !== 'profile') {
        allowed.add(settings.dominantHue);
      }
      const ok = profile.hueFamily.achromaticOnly
        ? m.maxRelativeChroma < 0.25 ||
          m.hueClusters.every((c) => c.families.some((f) => allowed.has(f)))
        : m.hueClusters.every((c) => c.families.some((f) => allowed.has(f)));
      out.push({
        key,
        target: r.dominantHue
          ? `${arcFor(r.dominantHue).label}-led`
          : 'achromatic',
        measured: measuredText(key, m),
        status: ok ? 'match' : 'off',
      });
      continue;
    }
    const test = tests[key]!;
    const target = (r as unknown as Record<string, string>)[key];
    const accepted = profile[key].accepted as string[];
    let status: ConformanceStatus = 'off';
    if (test(target, m)) status = 'match';
    else if (accepted.some((v) => test(v, m))) status = 'in-profile';
    out.push({ key, target, measured: measuredText(key, m), status });
  }
  return out;
}

export { tests as characteristicTests };
