// Imagery's fixed vocabulary and rules. See imagery_decisions.md.

export const MEDIUMS = ['photography', 'illustration', 'abstract'] as const;
export type Medium = (typeof MEDIUMS)[number];

export const PLACEMENTS = [
  'empty',
  'error',
  'onboarding',
  'success',
  'hero',
  'opener',
  'explainer',
  'sign-in',
] as const;
export type Placement = (typeof PLACEMENTS)[number];

export const TREATMENTS = ['natural', 'tinted', 'mono', 'duotone'] as const;
export type Treatment = (typeof TREATMENTS)[number];

export const PATTERNS = ['grid', 'dots', 'contour', 'gradient'] as const;
export type Pattern = (typeof PATTERNS)[number];

export interface Trait {
  words: readonly string[];
  many: boolean;
}

/** The brief's traits per medium, each with its fixed words. */
export const TRAITS: Record<'photography' | 'illustration',
  Record<string, Trait>> = {
  photography: {
    realism: { words: ['documentary', 'staged'], many: false },
    light: { words: ['natural', 'studio', 'dramatic'], many: false },
    colour: { words: ['muted', 'natural', 'vivid'], many: false },
    framing: { words: ['detail', 'subject', 'scene'], many: true },
    people: { words: ['none', 'secondary', 'central'], many: false },
    energy: { words: ['still', 'motion'], many: false },
  },
  illustration: {
    geometry: { words: ['geometric', 'organic'], many: false },
    fill: { words: ['flat', 'shaded', 'textured'], many: false },
    detail: { words: ['minimal', 'medium', 'detailed'], many: false },
    dimension: { words: ['flat', 'isometric', '3d'], many: false },
    character: { words: ['objects', 'characters'], many: false },
  },
};

/** The fixed aspect ratios: name, numerator, denominator. */
export const RATIOS: readonly [name: string, n: number, d: number][] = [
  ['square', 1, 1],
  ['portrait', 4, 5],
  ['standard', 4, 3],
  ['photo', 3, 2],
  ['wide', 16, 9],
  ['cinema', 21, 9],
];

/**
 * Whether images get the project's full line or the faint edge: full
 * only when lines are bold or heavy and cards have lines (borders and
 * elevation agreed this).
 */
export function edgeMode(lines: string, depth: string): 'full' | 'faint' {
  const heavy = lines === 'bold' || lines === 'heavy';
  const lined = depth === 'outlined' || depth === 'hard';
  return heavy && lined ? 'full' : 'faint';
}
