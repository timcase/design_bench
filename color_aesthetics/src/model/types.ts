// Core domain types. Three concepts are deliberately kept separate:
//   Aesthetic        identity and reference content (catalog data)
//   AestheticProfile the nine characteristics and generation preferences
//   Palette          a generated candidate (see generator/types.ts)

export interface Family {
  id: string;
  name: string;
}

export interface Aesthetic {
  id: string;
  /** Position in the original catalog, 1–28. */
  number: number;
  name: string;
  familyId: string;
  description: string;
  /** Representative palette, verbatim from color-aesthetics.html. */
  palette: string[];
  /** Keyword tags, verbatim from color-aesthetics.html. */
  tags: string[];
  /**
   * What makes the aesthetic recognizable. Authored for this tool; it is
   * not present in either reference file.
   */
  signature: string;
}

export type Temperature = 'cool' | 'neutral' | 'warm' | 'mixed';
export type ChromaLevel = 'very-low' | 'low' | 'medium' | 'high' | 'very-high';
export type LightnessLevel = 'dark' | 'medium' | 'light' | 'mixed';
export type ContrastLevel = 'low' | 'moderate' | 'high' | 'extreme';
export type HueDiversity = 'monochromatic' | 'limited' | 'diverse';
export type HueHarmony =
  | 'achromatic'
  | 'monochromatic'
  | 'analogous'
  | 'complementary'
  | 'triadic'
  | 'primary'
  | 'mixed'
  | 'spectral';
export type NeutralDominance = 'low' | 'medium' | 'high' | 'very-high';
export type AccentStrategy =
  'none' | 'restrained' | 'prominent' | 'multiple' | 'blended';
export type BaseHue =
  'red' | 'orange' | 'yellow' | 'green' | 'cyan' | 'blue' | 'violet' | 'pink';

/**
 * A characteristic as it appears in a profile.
 *   source    the verbatim cell from color-aesthetics-characteristics.md
 *   accepted  every value the profile allows (a range is expanded)
 *   preferred the default; the first-listed term unless overridden
 */
export interface Characteristic<T extends string> {
  source: string;
  accepted: T[];
  preferred: T;
}

export interface ChromaCharacteristic extends Characteristic<ChromaLevel> {
  /** "High accents": neutrals stay near-neutral, only accents carry chroma. */
  accentsOnly: boolean;
}

export interface ContrastCharacteristic extends Characteristic<ContrastLevel> {
  /** "High tonal": contrast comes from lightness, carried by neutrals. */
  tonal: boolean;
}

/** Fixed constraints implied by a descriptive hue term such as "gold". */
export interface HueConstraints {
  chromaMax?: ChromaLevel;
  chromaMin?: ChromaLevel;
  /** OKLCH lightness bounds, 0–1. */
  lightnessMin?: number;
  lightnessMax?: number;
  /** Narrower OKLCH hue arc in degrees than the base family provides. */
  arc?: [number, number];
}

export interface HueFamilyEntry {
  /** The original term, e.g. "gold" or "warm neutrals". */
  term: string;
  /** Base hue families it maps to; empty for neutral or achromatic terms. */
  hues: BaseHue[];
  kind: 'hue' | 'descriptor' | 'neutral' | 'multicolor';
  constraints: HueConstraints;
  /** "black": the darkest neutral is pinned close to black. */
  nearBlackAnchor?: boolean;
}

export interface HueFamilyCharacteristic {
  source: string;
  entries: HueFamilyEntry[];
  /** Union of every entry's base hues. */
  hues: BaseHue[];
  /** True when the profile allows no chromatic hue at all. */
  achromaticOnly: boolean;
}

export interface AestheticProfile {
  aestheticId: string;
  temperature: Characteristic<Temperature>;
  chroma: ChromaCharacteristic;
  lightness: Characteristic<LightnessLevel>;
  hueFamily: HueFamilyCharacteristic;
  contrast: ContrastCharacteristic;
  hueDiversity: Characteristic<HueDiversity>;
  hueHarmony: Characteristic<HueHarmony>;
  neutralDominance: Characteristic<NeutralDominance>;
  accentStrategy: Characteristic<AccentStrategy>;
}

export type CharacteristicKey = Exclude<keyof AestheticProfile, 'aestheticId'>;

// ---------------------------------------------------------------------
// Generation profiles (version 2). Built from the verbatim source
// profile plus documented corrections and generation parameters. See
// docs/taxonomy-audit.md.
// ---------------------------------------------------------------------

/**
 * Where colored swatches sit in each hue's gamut:
 *   clear   pure colors and tints (lighter side of the feasible band)
 *   muted   tones: the middle of the band, chroma from the lower part
 *   deep    shades: the darker side of the band, full chroma
 *   earthy  muted shades: the darker side, chroma from the lower part
 */
export type Treatment = 'clear' | 'muted' | 'deep' | 'earthy';

export type PaletteRole =
  'canvas' | 'surface' | 'foreground' | 'primary' | 'secondary' | 'accent';

/** Approximate share of use for each role; sums to 1. */
export type CompositionWeights = Record<PaletteRole, number>;

export type CorrectionClass =
  'profile' | 'measurement' | 'reference' | 'ambiguous';

export interface Correction {
  characteristic: CharacteristicKey;
  source: string;
  normalized: string;
  class: CorrectionClass;
  rationale: string;
}

/**
 * How colored canvases and surfaces are rendered (version 3):
 *   soft  pale tints (light canvas) or deep shades (dark canvas) near the
 *         canvas lightness, relative chroma at most 0.35
 *   bold  full-strength color fields
 */
export type FieldColor = 'soft' | 'bold';

export interface GenerationProfile extends AestheticProfile {
  version: 3;
  fieldColor: FieldColor;
  fieldColorRationale: string;
  treatment: Characteristic<Treatment>;
  treatmentRationale: string;
  composition: CompositionWeights;
  corrections: Correction[];
}
