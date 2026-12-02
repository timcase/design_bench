import type { Measurement } from '../color/analyze';
import type { PerceptualClass } from '../color/neutrality';
import type { Adjustment } from '../color/placement';
import type { Okhsl, Oklch } from '../color/space';
import type {
  AccentStrategy,
  BaseHue,
  CharacteristicKey,
  ChromaLevel,
  CompositionWeights,
  ContrastLevel,
  HueDiversity,
  HueHarmony,
  LightnessLevel,
  NeutralDominance,
  PaletteRole,
  Temperature,
  Treatment,
} from '../model/types';

export const GENERATOR_VERSION = 3;

/** "profile" means: sample within the aesthetic's accepted values. */
export type Pinned<T> = T | 'profile';

/** The six designer-facing controls. */
export interface GenerationSettings {
  temperature: Pinned<Temperature>;
  chroma: Pinned<ChromaLevel>;
  lightness: Pinned<LightnessLevel>;
  contrast: Pinned<ContrastLevel>;
  dominantHue: Pinned<BaseHue>;
  hueDiversity: Pinned<HueDiversity>;
}

export const defaultSettings: GenerationSettings = {
  temperature: 'profile',
  chroma: 'profile',
  lightness: 'profile',
  contrast: 'profile',
  dominantHue: 'profile',
  hueDiversity: 'profile',
};

/** The concrete values one candidate was built from. */
export interface ResolvedCharacteristics {
  temperature: Temperature;
  chroma: ChromaLevel;
  lightness: LightnessLevel;
  contrast: ContrastLevel;
  /** null when no hue family applies (achromatic profile). */
  dominantHue: BaseHue | null;
  hueDiversity: HueDiversity;
  hueHarmony: HueHarmony;
  neutralDominance: NeutralDominance;
  accentStrategy: AccentStrategy;
  treatment: Treatment;
  /** Canvas side: light or dark. */
  polarity: 'light' | 'dark';
}

export interface Swatch {
  hex: string;
  oklch: Oklch;
  okhsl: Okhsl;
  /** The OKLCH color requested before mapping into sRGB. */
  target: Oklch;
  perceptual: PerceptualClass;
  /** Cusp-relative position for placed colors (-1 shade … +1 tint). */
  position?: number;
  adjustments: Adjustment[];
}

export type ConformanceStatus = 'match' | 'in-profile' | 'off' | 'unmeasured';

export interface Conformance {
  key: CharacteristicKey;
  target: string;
  measured: string;
  status: ConformanceStatus;
}

export interface Palette {
  id: string;
  version: typeof GENERATOR_VERSION;
  aestheticId: string;
  seed: string;
  candidateIndex: number;
  attempt: number;
  settings: GenerationSettings;
  resolved: ResolvedCharacteristics;
  /** Hue angles (OKLCH) chosen for the color roles. */
  hues: number[];
  /** Distinct colors. Roles may share a color. */
  colors: Swatch[];
  /** Index into `colors` for each role. */
  roles: Record<PaletteRole, number>;
  weights: CompositionWeights;
  measurement: Measurement;
  conformance: Conformance[];
  notes: string[];
}

export function roleHex(p: Palette, role: PaletteRole): string {
  return p.colors[p.roles[role]].hex;
}

export function roleHexes(p: Palette): Record<PaletteRole, string> {
  return Object.fromEntries(
    (Object.keys(p.roles) as PaletteRole[]).map((r) => [r, roleHex(p, r)]),
  ) as Record<PaletteRole, string>;
}

/** Roles that use the color at `index`. */
export function rolesOf(p: Palette, index: number): PaletteRole[] {
  return (Object.keys(p.roles) as PaletteRole[]).filter(
    (r) => p.roles[r] === index,
  );
}
