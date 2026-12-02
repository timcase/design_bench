// Qualitative scales and their quantitative interpretation.
//
// This file is the single place where words such as "low chroma" or
// "high contrast" are given numbers. The generator samples inside these
// ranges and the analyzer classifies measured colors with the same
// boundaries, so generation and measurement cannot drift apart.
//
// All lightness and chroma values are OKLCH. "Relative chroma" is OKLCH
// chroma divided by the most chroma sRGB can show at that hue (the cusp),
// which keeps cyan (cusp ~0.15) comparable with magenta (cusp ~0.32).

import type {
  AccentStrategy,
  CharacteristicKey,
  ChromaLevel,
  ContrastLevel,
  HueDiversity,
  HueHarmony,
  LightnessLevel,
  NeutralDominance,
  Temperature,
  Treatment,
} from './types';

export type Range = readonly [number, number];

export interface ScaleValue<T extends string> {
  value: T;
  label: string;
  hint: string;
}

/** Ordered values. Ordinal scales are listed low to high. */
export const temperatureScale: ScaleValue<Temperature>[] = [
  { value: 'cool', label: 'Cool', hint: 'blues, cyans, cool grays' },
  { value: 'neutral', label: 'Neutral', hint: 'neither warm nor cool' },
  { value: 'warm', label: 'Warm', hint: 'reds, oranges, warm whites' },
  { value: 'mixed', label: 'Mixed', hint: 'warm and cool together' },
];

export const chromaScale: ScaleValue<ChromaLevel>[] = [
  { value: 'very-low', label: 'Very low', hint: 'almost gray' },
  { value: 'low', label: 'Low', hint: 'muted, dusty' },
  { value: 'medium', label: 'Medium', hint: 'clear but not loud' },
  { value: 'high', label: 'High', hint: 'vivid' },
  { value: 'very-high', label: 'Very high', hint: 'neon, fully saturated' },
];

export const lightnessScale: ScaleValue<LightnessLevel>[] = [
  { value: 'dark', label: 'Dark', hint: 'dark background' },
  { value: 'medium', label: 'Medium', hint: 'mid-tone background' },
  { value: 'light', label: 'Light', hint: 'light background' },
  { value: 'mixed', label: 'Mixed', hint: 'light or dark background' },
];

export const contrastScale: ScaleValue<ContrastLevel>[] = [
  { value: 'low', label: 'Low', hint: 'soft, close tones' },
  { value: 'moderate', label: 'Moderate', hint: 'clear but gentle' },
  { value: 'high', label: 'High', hint: 'crisp separation' },
  { value: 'extreme', label: 'Extreme', hint: 'near black on white' },
];

export const hueDiversityScale: ScaleValue<HueDiversity>[] = [
  { value: 'monochromatic', label: 'Monochromatic', hint: 'one hue' },
  { value: 'limited', label: 'Limited', hint: 'two hues' },
  { value: 'diverse', label: 'Diverse', hint: 'three or more hues' },
];

export const hueHarmonyScale: ScaleValue<HueHarmony>[] = [
  { value: 'achromatic', label: 'Achromatic', hint: 'no real hue' },
  { value: 'monochromatic', label: 'Monochromatic', hint: 'one hue' },
  { value: 'analogous', label: 'Analogous', hint: 'neighboring hues' },
  { value: 'complementary', label: 'Complementary', hint: 'opposite hues' },
  { value: 'triadic', label: 'Triadic', hint: 'three evenly spaced hues' },
  { value: 'primary', label: 'Primary', hint: 'red, yellow and blue' },
  { value: 'mixed', label: 'Mixed', hint: 'hues chosen by family' },
  { value: 'spectral', label: 'Spectral', hint: 'a smooth hue sweep' },
];

export const neutralDominanceScale: ScaleValue<NeutralDominance>[] = [
  { value: 'low', label: 'Low', hint: 'mostly color' },
  { value: 'medium', label: 'Medium', hint: 'balanced' },
  { value: 'high', label: 'High', hint: 'mostly neutrals' },
  { value: 'very-high', label: 'Very high', hint: 'nearly all neutral' },
];

export const accentStrategyScale: ScaleValue<AccentStrategy>[] = [
  { value: 'none', label: 'None', hint: 'no distinct accent' },
  { value: 'restrained', label: 'Restrained', hint: 'one quiet accent' },
  { value: 'prominent', label: 'Prominent', hint: 'one strong accent' },
  { value: 'multiple', label: 'Multiple', hint: 'several accents' },
  { value: 'blended', label: 'Blended', hint: 'accents flow together' },
];

export const treatmentScale: ScaleValue<Treatment>[] = [
  { value: 'clear', label: 'Clear', hint: 'pure colors and tints' },
  { value: 'muted', label: 'Muted', hint: 'grayed tones' },
  { value: 'deep', label: 'Deep', hint: 'rich shades' },
  { value: 'earthy', label: 'Earthy', hint: 'muted shades: olive, ochre' },
];

export type ScaleKey = Exclude<CharacteristicKey, 'hueFamily'>;

export const scales: Record<ScaleKey, ScaleValue<string>[]> = {
  temperature: temperatureScale,
  chroma: chromaScale,
  lightness: lightnessScale,
  contrast: contrastScale,
  hueDiversity: hueDiversityScale,
  hueHarmony: hueHarmonyScale,
  neutralDominance: neutralDominanceScale,
  accentStrategy: accentStrategyScale,
};

/**
 * Which scales are ordinal, and over which values. A range such as
 * "Low–medium" expands to every value between its endpoints on this
 * axis. Values outside the axis (e.g. temperature "mixed") can only be
 * listed explicitly.
 */
export const ordinalAxes: Partial<Record<ScaleKey, string[]>> = {
  temperature: ['cool', 'neutral', 'warm'],
  chroma: ['very-low', 'low', 'medium', 'high', 'very-high'],
  lightness: ['dark', 'medium', 'light'],
  contrast: ['low', 'moderate', 'high', 'extreme'],
  hueDiversity: ['monochromatic', 'limited', 'diverse'],
  neutralDominance: ['low', 'medium', 'high', 'very-high'],
};

export interface CharacteristicInfo {
  key: CharacteristicKey;
  name: string;
  question: string;
  group: 'Color properties' | 'Color relationships' | 'Composition';
  /** Exposed as a generator control in this iteration. */
  editable: boolean;
}

export const characteristicInfo: CharacteristicInfo[] = [
  {
    key: 'temperature',
    name: 'Temperature',
    question: 'Do the colors feel warm or cool?',
    group: 'Color properties',
    editable: true,
  },
  {
    key: 'chroma',
    name: 'Chroma',
    question: 'How saturated are the colored swatches?',
    group: 'Color properties',
    editable: true,
  },
  {
    key: 'lightness',
    name: 'Lightness',
    question: 'Is the overall field light or dark?',
    group: 'Color properties',
    editable: true,
  },
  {
    key: 'hueFamily',
    name: 'Hue family',
    question: 'Which hues does it draw on?',
    group: 'Color properties',
    editable: true,
  },
  {
    key: 'contrast',
    name: 'Contrast',
    question: 'How far apart are the lightest and darkest tones?',
    group: 'Color relationships',
    editable: true,
  },
  {
    key: 'hueDiversity',
    name: 'Hue diversity',
    question: 'How many different hues appear?',
    group: 'Color relationships',
    editable: true,
  },
  {
    key: 'hueHarmony',
    name: 'Hue harmony',
    question: 'How are the hues related on the color wheel?',
    group: 'Color relationships',
    editable: false,
  },
  {
    key: 'neutralDominance',
    name: 'Neutral dominance',
    question: 'How much of the palette is neutral?',
    group: 'Composition',
    editable: false,
  },
  {
    key: 'accentStrategy',
    name: 'Accent strategy',
    question: 'How are accent colors used?',
    group: 'Composition',
    editable: false,
  },
];

export function infoFor(key: CharacteristicKey): CharacteristicInfo {
  const info = characteristicInfo.find((c) => c.key === key);
  if (!info) throw new Error(`Unknown characteristic ${key}`);
  return info;
}

export function labelFor(key: ScaleKey, value: string): string {
  return scales[key].find((v) => v.value === value)?.label ?? value;
}

// ---------------------------------------------------------------------
// Quantitative mapping. Each table maps a qualitative level to a range.
// ---------------------------------------------------------------------

/** Relative chroma (C / cusp C at that hue) of chromatic swatches. */
export const chromaRanges: Record<ChromaLevel, Range> = {
  'very-low': [0.03, 0.1],
  low: [0.12, 0.25],
  medium: [0.25, 0.5],
  high: [0.5, 0.78],
  'very-high': [0.78, 1.0],
};

/** OKLCH lightness of the ground (the dominant background color). */
export const groundLightness: Record<
  Exclude<LightnessLevel, 'mixed'>,
  Range
> = {
  dark: [0.13, 0.24],
  medium: [0.6, 0.74],
  light: [0.93, 0.985],
};

/**
 * Version 3: contrast is the WCAG 2 ratio between the foreground (text)
 * and the canvas, and never below 4.5:1 against canvas or surface. The
 * source says its contrast "describes the aesthetic impression, not
 * permission to use inaccessible text", so lower contrast means softer
 * text above the floor, not unreadable text.
 */
export const TEXT_CONTRAST_FLOOR = 4.5;
export const contrastRatios: Record<ContrastLevel, Range> = {
  low: [4.6, 6],
  moderate: [6, 9],
  high: [9, 14],
  extreme: [14, 20],
};

/** Version-2 ranges (OKLCH lightness distance), kept for comparison. */
export const contrastRanges: Record<ContrastLevel, Range> = {
  low: [0.2, 0.34],
  moderate: [0.37, 0.52],
  high: [0.56, 0.72],
  extreme: [0.76, 0.9],
};

/**
 * A swatch is neutral when its relative chroma is below this value (the
 * top of "very low"), or its absolute OKLCH chroma is below
 * NEUTRAL_ABSOLUTE. Relative rather than absolute, so a dusty yellow and
 * a dusty blue are judged alike.
 */
export const NEUTRAL_RELATIVE = 0.1;
export const NEUTRAL_ABSOLUTE = 0.012;

/** Number of neutral swatches in a five-swatch palette. */
export const neutralCount: Record<NeutralDominance, number> = {
  low: 1,
  medium: 2,
  high: 3,
  'very-high': 4,
};

export const PALETTE_SIZE = 5;

/** Target count of distinct hues. "Diverse" may rise to 4 when room. */
export const hueCount: Record<HueDiversity, number> = {
  monochromatic: 1,
  limited: 2,
  diverse: 3,
};

/** Classification boundaries used by the analyzer. */
export const classify = {
  chroma(ratio: number): ChromaLevel {
    if (ratio < 0.1) return 'very-low';
    if (ratio < 0.25) return 'low';
    if (ratio < 0.5) return 'medium';
    if (ratio < 0.78) return 'high';
    return 'very-high';
  },
  lightness(l: number): Exclude<LightnessLevel, 'mixed'> {
    if (l < 0.42) return 'dark';
    if (l < 0.82) return 'medium';
    return 'light';
  },
  contrastRatio(ratio: number): ContrastLevel {
    if (ratio < 6) return 'low';
    if (ratio < 9) return 'moderate';
    if (ratio < 14) return 'high';
    return 'extreme';
  },
  contrast(deltaL: number): ContrastLevel {
    if (deltaL < 0.355) return 'low';
    if (deltaL < 0.54) return 'moderate';
    if (deltaL < 0.74) return 'high';
    return 'extreme';
  },
  neutralShare(share: number): NeutralDominance {
    if (share >= 0.8) return 'very-high';
    if (share >= 0.6) return 'high';
    if (share >= 0.4) return 'medium';
    return 'low';
  },
  hueClusters(n: number): HueDiversity {
    if (n <= 1) return 'monochromatic';
    if (n === 2) return 'limited';
    return 'diverse';
  },
};
