// Generation profiles, version 2.
//
// The verbatim source profiles (profiles.ts) are never edited. This
// file records, per aesthetic:
//   - corrections: replacement cells, each with a class and rationale
//     (see docs/taxonomy-audit.md); provisional until visual review
//   - treatment: an explicit generation parameter (clear, muted, deep,
//     earthy), written in the same "A / B" grammar as the source cells;
//     the first value is preferred
//   - composition: optional overrides of the default role weights
//
// The generator reads only the resulting GenerationProfile; it never
// inspects names or descriptions.

import type {
  CompositionWeights,
  Correction,
  PaletteRole,
} from '../model/types';

export const GENERATION_PROFILE_VERSION = 3;

/** Default usage weights. Design assumptions, not measured facts. */
export const defaultComposition: CompositionWeights = {
  canvas: 0.4,
  surface: 0.2,
  foreground: 0.1,
  primary: 0.15,
  secondary: 0.1,
  accent: 0.05,
};

export interface NormalizedEntry {
  treatment: string;
  treatmentRationale: string;
  /**
   * Version 3: full-strength color fields are reserved for aesthetics
   * where they are intended (palette_evaluation.md, fix 2). Default
   * "soft".
   */
  fieldColor?: { value: 'soft' | 'bold'; rationale: string };
  corrections?: Correction[];
  composition?: Partial<Record<PaletteRole, number>> & { rationale: string };
}

export const normalized: Record<string, NormalizedEntry> = {
  minimalist: {
    treatment: 'Muted',
    treatmentRationale: 'Near-achromatic with one restrained accent.',
    composition: {
      canvas: 0.45,
      surface: 0.25,
      secondary: 0.05,
      accent: 0.05,
      primary: 0.1,
      rationale:
        'Neutral field covers almost everything; color is a small mark.',
    },
  },
  scandinavian: {
    treatment: 'Muted / clear',
    treatmentRationale: 'Muted earth tones and pale woods: tones and tints.',
  },
  japandi: {
    treatment: 'Muted / earthy',
    treatmentRationale: 'Desaturated greens, stone and sand.',
  },
  swiss: {
    treatment: 'Clear',
    treatmentRationale: 'Flat, pure primary accents.',
    composition: {
      accent: 0.1,
      secondary: 0.05,
      rationale: 'Accents are deliberate and visible, not incidental.',
    },
  },
  corporate: {
    treatment: 'Deep / muted',
    treatmentRationale: 'Navy and slate: shades and tones of blue.',
  },
  heritage: {
    treatment: 'Deep / earthy',
    treatmentRationale: 'Deep forest green, burgundy, navy, antique gold.',
    corrections: [
      {
        characteristic: 'hueFamily',
        source: 'Green, red, gold',
        normalized: 'Green, red, gold, navy',
        class: 'profile',
        rationale:
          'The description names navy. Without a cool family the ' +
          '"Warm–mixed" temperature cannot be reached.',
      },
    ],
  },
  clinical: {
    treatment: 'Clear / muted',
    treatmentRationale: 'Clean cool blues and cyan on white.',
  },
  industrial: {
    treatment: 'Muted',
    treatmentRationale: 'Steel and concrete; muted safety colors.',
  },
  calm: {
    treatment: 'Muted / clear',
    treatmentRationale: 'Low-chroma blue-greens and pale tints.',
  },
  earthy: {
    treatment: 'Earthy / muted',
    treatmentRationale: 'Olive, moss, soil, ochre and clay.',
  },
  warm: {
    treatment: 'Muted / earthy',
    treatmentRationale: 'Peach and terracotta tones; caramel and brown.',
  },
  fresh: {
    treatment: 'Clear',
    treatmentRationale: 'Bright mint, aqua and citrus.',
    corrections: [
      {
        characteristic: 'hueHarmony',
        source: 'Analogous',
        normalized: 'Analogous / mixed',
        class: 'profile',
        rationale:
          'The description pairs citrus with mint and aqua, and the ' +
          'reference yellow sits about 90° from them.',
      },
    ],
  },
  luxury: {
    treatment: 'Deep',
    treatmentRationale: 'Black, gold and deep jewel tones.',
  },
  understated: {
    treatment: 'Muted / earthy',
    treatmentRationale: 'Tonal warm neutrals from ivory to umber.',
  },
  moody: {
    treatment: 'Deep / muted',
    treatmentRationale: 'Midnight blue, plum and shadowed violet.',
  },
  romantic: {
    treatment: 'Muted / deep',
    treatmentRationale: 'Dusty rose and mauve; wine as the deep note.',
  },
  playful: {
    treatment: 'Clear',
    treatmentRationale: 'Bright multicolor.',
    composition: {
      canvas: 0.3,
      surface: 0.15,
      primary: 0.2,
      secondary: 0.15,
      accent: 0.1,
      rationale: 'Multicolor aesthetics use color across larger areas.',
    },
  },
  pastel: {
    treatment: 'Clear',
    treatmentRationale: 'Pastels are tints.',
    corrections: [
      {
        characteristic: 'hueFamily',
        source: 'Pink, violet, blue',
        normalized: 'Pink, violet, blue, green, yellow',
        class: 'profile',
        rationale:
          'The description lists mint and soft yellow; the reference ' +
          'contains both.',
      },
    ],
  },
  pop: {
    treatment: 'Clear',
    treatmentRationale: 'Highly saturated pure colors.',
    fieldColor: {
      value: 'bold',
      rationale:
        'Loud, saturated color is the identity, and neutral dominance is ' +
        'Low; the review notes overload risk, kept as an open issue.',
    },
    composition: {
      canvas: 0.3,
      surface: 0.15,
      primary: 0.2,
      secondary: 0.15,
      accent: 0.1,
      rationale: 'Saturated color covers large areas, not just accents.',
    },
  },
  bold: {
    treatment: 'Clear',
    treatmentRationale: 'Acid yellow and intense red at full strength.',
    corrections: [
      {
        characteristic: 'temperature',
        source: 'Mixed',
        normalized: 'Warm',
        class: 'profile',
        rationale:
          'Every listed family (red, yellow, black) is warm or neutral, ' +
          'and so are the description and reference. The clash is ' +
          'carried by harmony and extreme contrast.',
      },
    ],
  },
  midcentury: {
    treatment: 'Earthy / muted',
    treatmentRationale: 'Mustard, burnt orange, avocado: muted shades.',
  },
  artdeco: {
    treatment: 'Deep / muted',
    treatmentRationale: 'Gold, emerald, burgundy and midnight blue.',
    corrections: [
      {
        characteristic: 'hueFamily',
        source: 'Gold, green, red',
        normalized: 'Gold, green, red, midnight blue',
        class: 'profile',
        rationale:
          'The description names midnight blue and the reference ' +
          'contains it (#142C37). It also makes "Warm–mixed" reachable.',
      },
    ],
  },
  vintageprint: {
    treatment: 'Muted / earthy',
    treatmentRationale: 'Faded vermilion and muted blue on paper.',
  },
  synthwave: {
    treatment: 'Clear',
    treatmentRationale: 'Neon magenta, cyan and purple.',
    corrections: [
      {
        characteristic: 'hueDiversity',
        source: 'Limited',
        normalized: 'Limited–diverse',
        class: 'profile',
        rationale:
          'The description names three hues, the profile lists three ' +
          'families and the reference shows three.',
      },
    ],
  },
  hightech: {
    treatment: 'Clear',
    treatmentRationale: 'Electric blue and luminous cyan.',
  },
  cyberpunk: {
    treatment: 'Clear',
    treatmentRationale: 'Acid neons.',
  },
  iridescent: {
    treatment: 'Clear',
    treatmentRationale: 'Pearlescent tints.',
  },
  neobrutalist: {
    treatment: 'Clear',
    treatmentRationale: 'Vivid flat colors.',
    fieldColor: {
      value: 'bold',
      rationale:
        'Vivid flat color blocks; the review found strong fields more ' +
        'fitting here.',
    },
    corrections: [
      {
        characteristic: 'temperature',
        source: 'Mixed',
        normalized: 'Warm',
        class: 'profile',
        rationale:
          'Yellow, orange and acid green are warm or neutral, as is the ' +
          'reference. The disruptive quality is carried by harmony and ' +
          'extreme contrast.',
      },
    ],
    composition: {
      canvas: 0.35,
      primary: 0.2,
      accent: 0.1,
      secondary: 0.05,
      rationale: 'Vivid flat color fills large blocks.',
    },
  },
};
