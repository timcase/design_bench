// Palette generation, version 2. See docs/generation.md and
// docs/palette-composition.md.
//
//   1. Select candidate settings: candidate 1 uses the preferred values;
//      candidates 2–4 are the combinations of accepted values that
//      differ most from those already chosen (seeded tie-breaking).
//   2. Frame: canvas side (light or dark) from lightness; foreground at
//      the contrast distance; surface a small step from the canvas.
//   3. Hue set from dominant hue, harmony and diversity, fitted to the
//      profile's hue arcs and nudged by temperature.
//   4. Composition from neutral dominance: which roles are neutral and
//      which roles share a color.
//   5. Color roles placed by color/placement.ts (treatment, chroma,
//      tone target, hue-term limits), then mapped into sRGB.
//   6. Measure; retry to keep candidates apart (a diagnostic distance,
//      not a gate).

import { analyzeComposition, ROLES } from '../color/analyze';
import { perceptualClass } from '../color/neutrality';
import { place, treatmentChroma, type Adjustment } from '../color/placement';
import {
  contrastRatio,
  cusp,
  hexToOkhsl,
  oklabDistance,
  toGamutHex,
  type Oklch,
} from '../color/space';
import {
  arcFor,
  baseHues,
  COOL_POLE,
  entryArcs,
  hueDelta,
  hueTemperature,
  hueWarmth,
  inArc,
  normalizeHue,
  projectToArcs,
  WARM_POLE,
} from '../model/hues';
import {
  chromaRanges,
  contrastRatios,
  TEXT_CONTRAST_FLOOR,
  hueCount,
  type Range,
} from '../model/scales';
import type {
  BaseHue,
  ChromaLevel,
  GenerationProfile,
  HueConstraints,
  HueFamilyEntry,
  PaletteRole,
  Treatment,
} from '../model/types';
import { checkConformance } from './conformance';
import { createRng, type Rng } from './random';
import {
  defaultSettings,
  GENERATOR_VERSION,
  roleHexes,
  type GenerationSettings,
  type Palette,
  type ResolvedCharacteristics,
  type Swatch,
} from './types';

export const DEFAULT_CANDIDATES = 4;
/** Role-aware distance used to steer retries. Diagnostic, not a gate. */
export const DIVERSITY_DIAGNOSTIC = 0.05;
const MAX_ATTEMPTS = 6;
/** Hues closer than this are measured as one (see analyze.ts). */
const MIN_HUE_SEPARATION = 26;
/** Relative chroma cap for colored canvases and surfaces when soft. */
export const SOFT_FIELD_CHROMA = 0.35;
/** Colors closer than this (OKLab) are merged into one shared color. */
const MERGE_DISTANCE = 0.02;

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

// ---------------------------------------------------------------------
// 1. Candidate settings
// ---------------------------------------------------------------------

type DimKey = keyof ResolvedCharacteristics;

interface Dim {
  key: DimKey;
  values: string[];
  weight: number;
}

/** Expected visual impact of changing each value; steers selection. */
export const dimensionWeights: Record<DimKey, number> = {
  // Version 3: lowered from 3. Flipping the canvas was the strongest
  // variation lever and produced unwanted dark variants (review).
  polarity: 1.5,
  dominantHue: 3,
  treatment: 2,
  chroma: 2,
  hueHarmony: 2,
  lightness: 1.5,
  contrast: 1.5,
  temperature: 1.5,
  neutralDominance: 1.5,
  accentStrategy: 1,
  hueDiversity: 1,
};

function dimensions(
  p: GenerationProfile,
  s: GenerationSettings,
  seed: string,
): Dim[] {
  const pick = (pinned: string, accepted: string[]) =>
    pinned === 'profile' ? accepted : [pinned];
  const multicolor = p.hueFamily.entries.some((e) => e.kind === 'multicolor');
  let hues: string[] = p.hueFamily.hues.length ? p.hueFamily.hues : ['none'];
  if (multicolor) hues = createRng(seed, 'multicolor').shuffle(baseHues);
  const dims: [DimKey, string[]][] = [
    ['temperature', pick(s.temperature, p.temperature.accepted)],
    ['chroma', pick(s.chroma, p.chroma.accepted)],
    ['lightness', pick(s.lightness, p.lightness.accepted)],
    ['contrast', pick(s.contrast, p.contrast.accepted)],
    ['dominantHue', pick(s.dominantHue, hues)],
    ['hueDiversity', pick(s.hueDiversity, p.hueDiversity.accepted)],
    ['hueHarmony', p.hueHarmony.accepted],
    ['neutralDominance', p.neutralDominance.accepted],
    ['accentStrategy', p.accentStrategy.accepted],
    ['treatment', p.treatment.accepted],
    // The preferred canvas side follows the preferred lightness, so a
    // Dark-first profile (Luxury, Art Deco) starts on a dark canvas.
    [
      'polarity',
      polarityFor(p.lightness.preferred)[0] === 'dark'
        ? ['dark', 'light']
        : ['light', 'dark'],
    ],
  ];
  return dims.map(([key, values]) => ({
    key,
    values,
    weight: dimensionWeights[key],
  }));
}

type Combo = Record<DimKey, string>;

/**
 * Canvas side for a lightness value. Version 3: "Medium" describes the
 * tone of the colors and keeps a light canvas; a dark canvas requires
 * the profile to accept Dark or Mixed lightness (review fix 3).
 */
export function polarityFor(lightness: string): ('light' | 'dark')[] {
  if (lightness === 'dark') return ['dark'];
  if (lightness === 'mixed') return ['light', 'dark'];
  return ['light'];
}

function valid(
  c: Combo,
  p: GenerationProfile,
  s: GenerationSettings = defaultSettings,
): boolean {
  if (!polarityFor(c.lightness).includes(c.polarity as 'light')) {
    return false;
  }
  // A pinned hue diversity of Limited or Diverse skips settings that
  // would cancel it (one-hue harmonies; "None" accents cap at two hues),
  // when the profile offers an alternative. Otherwise the generator
  // keeps the profile's value and reports it in a note.
  if (s.hueDiversity !== 'profile' && s.hueDiversity !== 'monochromatic') {
    const oneHue = (h: string) => h === 'monochromatic' || h === 'achromatic';
    if (oneHue(c.hueHarmony) && p.hueHarmony.accepted.some((h) => !oneHue(h))) {
      return false;
    }
    if (
      s.hueDiversity === 'diverse' &&
      c.accentStrategy === 'none' &&
      p.accentStrategy.accepted.some((a) => a !== 'none')
    ) {
      return false;
    }
  }
  if (
    (c.temperature === 'warm' || c.temperature === 'cool') &&
    c.dominantHue !== 'none'
  ) {
    const opposite = c.temperature === 'warm' ? 'cool' : 'warm';
    const fits = p.hueFamily.hues.some((h) => hueTemperature(h) !== opposite);
    if (fits && hueTemperature(c.dominantHue as BaseHue) === opposite) {
      return false;
    }
  }
  return true;
}

function enumerate(dims: Dim[], limit = 20000): Combo[] {
  let combos: Combo[] = [{} as Combo];
  for (const d of dims) {
    const next: Combo[] = [];
    outer: for (const c of combos) {
      for (const v of d.values) {
        next.push({ ...c, [d.key]: v });
        if (next.length >= limit) break outer;
      }
    }
    combos = next;
  }
  return combos;
}

function comboDistance(a: Combo, b: Combo, dims: Dim[]): number {
  return dims.reduce((s, d) => s + (a[d.key] === b[d.key] ? 0 : d.weight), 0);
}

/**
 * Chooses settings for `count` candidates. Candidate 1 takes the
 * preferred values (the first accepted value of each characteristic,
 * light canvas first); each next candidate maximizes its minimum
 * weighted distance to those already chosen. The seed decides ties.
 * Combinations repeat only when the profile allows fewer than `count`.
 */
export function selectCombinations(
  p: GenerationProfile,
  s: GenerationSettings,
  seed: string,
  count: number,
): { combos: Combo[]; available: number } {
  const dims = dimensions(p, s, seed);
  const all = createRng(seed, 'combos').shuffle(
    enumerate(dims).filter((c) => valid(c, p, s)),
  );
  const prefScore = (c: Combo) =>
    dims.reduce((sum, d) => sum + (c[d.key] === d.values[0] ? d.weight : 0), 0);
  const chosen: Combo[] = [];
  if (all.length) {
    chosen.push(all.reduce((a, b) => (prefScore(b) > prefScore(a) ? b : a)));
  }
  // The other canvas side is an optional variant: at most one candidate.
  const homeSide = chosen[0]?.polarity;
  const awayUsed = () => chosen.some((c) => c.polarity !== homeSide);
  let unique: number | undefined;
  while (chosen.length < count && all.length) {
    let best: Combo | null = null;
    let bestD = -1;
    for (const c of all) {
      if (c.polarity !== homeSide && awayUsed()) continue;
      const d = Math.min(...chosen.map((x) => comboDistance(x, c, dims)));
      if (d > bestD) {
        best = c;
        bestD = d;
      }
    }
    if (bestD > 0 && best) {
      chosen.push(best);
    } else {
      // Nothing new is eligible: repeat earlier settings in order.
      unique ??= chosen.length;
      chosen.push(chosen[(chosen.length - unique) % unique]);
    }
  }
  return { combos: chosen, available: all.length };
}

function toResolved(c: Combo): ResolvedCharacteristics {
  return {
    ...c,
    dominantHue: c.dominantHue === 'none' ? null : c.dominantHue,
  } as unknown as ResolvedCharacteristics;
}

// ---------------------------------------------------------------------
// 2. Frame
// ---------------------------------------------------------------------

interface Frame {
  canvas: number;
  surface: number;
  /** Target WCAG ratio between foreground and canvas. */
  textRatio: number;
}

export const canvasRanges: Record<'light' | 'dark', Range> = {
  light: [0.94, 0.985],
  dark: [0.12, 0.2],
};

function buildFrame(
  r: ResolvedCharacteristics,
  rng: Rng,
  nearBlack: boolean,
  notes: string[],
): Frame {
  let canvas = rng.range(...canvasRanges[r.polarity]);
  if (r.polarity === 'dark' && nearBlack) canvas = Math.min(canvas, 0.16);
  const light = r.polarity === 'light';
  const surface = light
    ? canvas - rng.range(0.025, 0.06)
    : canvas + rng.range(0.04, 0.08);
  void notes;
  return {
    canvas,
    surface,
    textRatio: rng.range(...contrastRatios[r.contrast]),
  };
}

// ---------------------------------------------------------------------
// 3. Hue set
// ---------------------------------------------------------------------

interface HueSlot {
  h: number;
  constraints: HueConstraints;
}

function allowedArcs(p: GenerationProfile): [number, number][] {
  const entries = p.hueFamily.entries;
  if (
    p.hueFamily.achromaticOnly ||
    entries.some((e) => e.kind === 'multicolor')
  ) {
    return [[0, 360]];
  }
  return entries.flatMap(entryArcs);
}

function entryForHue(
  p: GenerationProfile,
  h: number,
): HueFamilyEntry | undefined {
  return p.hueFamily.entries.find(
    (e) =>
      e.hues.length > 0 &&
      e.kind !== 'multicolor' &&
      entryArcs(e).some((a) => inArc(h, a)),
  );
}

function sampleInArc(rng: Rng, arc: [number, number]): number {
  const [s, e] = arc;
  const inset = (e - s) * 0.15;
  return normalizeHue(rng.range(s + inset, e - inset));
}

function buildHueSet(
  p: GenerationProfile,
  r: ResolvedCharacteristics,
  maxHues: number,
  rng: Rng,
  notes: string[],
): HueSlot[] {
  let h0: number;
  let primaryArc: [number, number] = [0, 360];
  let primaryEntry: HueFamilyEntry | undefined;
  if (r.dominantHue) {
    primaryEntry = p.hueFamily.entries.find(
      (e) => e.kind !== 'multicolor' && e.hues.includes(r.dominantHue!),
    );
    primaryArc = primaryEntry?.constraints.arc ?? arcFor(r.dominantHue).arc;
    h0 = sampleInArc(rng, primaryArc);
  } else {
    h0 =
      r.temperature === 'warm'
        ? WARM_POLE + rng.range(-25, 25)
        : r.temperature === 'cool'
          ? COOL_POLE + rng.range(-25, 25)
          : rng.range(0, 360);
  }

  let k = hueCount[r.hueDiversity];
  if (r.hueHarmony === 'monochromatic' || r.hueHarmony === 'achromatic') {
    if (k > 1 && r.hueDiversity === 'diverse') {
      notes.push(
        `${r.hueHarmony} harmony keeps a single hue; the profile allows ` +
          'no other harmony, so "diverse" hue diversity cannot apply.',
      );
    }
    k = 1;
  }
  if (k > maxHues) {
    notes.push(
      `The composition has room for ${maxHues} hue(s); ` +
        `"${r.hueDiversity}" diversity asks for ${k}.`,
    );
    k = maxHues;
  }

  const dir = rng.sign();
  const targets: number[] = [h0];
  const arcs = allowedArcs(p);
  const multicolor = arcs.length === 1 && arcs[0][1] - arcs[0][0] >= 360;
  if (r.hueHarmony === 'analogous') {
    const step = rng.range(28, 42);
    targets.push(h0 + dir * step, h0 - dir * step);
  } else if (r.hueHarmony === 'complementary') {
    const comp = h0 + 180 + rng.range(-15, 15);
    targets.push(comp, h0 + dir * rng.range(30, 45));
  } else if (r.hueHarmony === 'triadic') {
    const order = dir > 0 ? [120, 240] : [240, 120];
    for (const o of order) targets.push(h0 + o + rng.range(-10, 10));
  } else if (r.hueHarmony === 'spectral') {
    const step = rng.range(35, 55);
    for (let j = 1; j < 4; j++) targets.push(h0 + dir * j * step);
  } else if (r.hueHarmony === 'mixed' || r.hueHarmony === 'primary') {
    const pool =
      r.hueHarmony === 'primary'
        ? (['red', 'yellow', 'blue'] as BaseHue[])
        : multicolor
          ? baseHues
          : p.hueFamily.hues;
    for (const fam of rng.shuffle(pool.filter((x) => x !== r.dominantHue))) {
      const e = p.hueFamily.entries.find(
        (x) => x.kind !== 'multicolor' && x.hues.includes(fam),
      );
      targets.push(sampleInArc(rng, e?.constraints.arc ?? arcFor(fam).arc));
    }
    while (targets.length < 4) {
      targets.push(h0 + dir * rng.range(90, 150) * targets.length);
    }
  }

  const pole =
    r.temperature === 'warm'
      ? WARM_POLE
      : r.temperature === 'cool'
        ? COOL_POLE
        : null;
  const fit = (t: number, j: number) => {
    let h = normalizeHue(t);
    if (pole !== null) h += clamp(hueDelta(h, pole), -12, 12);
    if (j === 0) return projectToArcs(h, [primaryArc]);
    return multicolor ? normalizeHue(h) : projectToArcs(h, arcs);
  };
  const slots: HueSlot[] = [];
  const sep = (x: number) =>
    Math.min(...slots.map((s) => Math.abs(hueDelta(s.h, x))));
  for (let j = 0; j < targets.length && slots.length < k; j++) {
    let h = fit(targets[j], j);
    if (j > 0) {
      const mirrored = fit(2 * slots[0].h - targets[j], j);
      if (sep(h) < MIN_HUE_SEPARATION && sep(mirrored) > sep(h)) h = mirrored;
      // A target that collapses onto an existing hue is skipped rather
      // than forced; the profile may simply not have room for it.
      if (sep(h) < MIN_HUE_SEPARATION) continue;
    }
    const entry = j === 0 ? primaryEntry : entryForHue(p, h);
    slots.push({ h, constraints: entry?.constraints ?? {} });
  }
  const bent = slots.some(
    (sl, j) =>
      j > 0 &&
      j < targets.length &&
      Math.abs(hueDelta(sl.h, normalizeHue(targets[j]))) > 30,
  );
  if (bent && ['complementary', 'triadic', 'spectral'].includes(r.hueHarmony)) {
    notes.push(
      `${r.hueHarmony} harmony was bent to fit the profile's hue ` +
        'families.',
    );
  }
  // "Limited" accepts one hue, so only report a shortfall that leaves
  // a "diverse" profile without its third hue.
  if (slots.length < k && r.hueDiversity === 'diverse') {
    notes.push(
      `Only ${slots.length} distinct hue(s) fit the profile's hue ` +
        `families for ${r.hueHarmony} harmony.`,
    );
  }

  // Mixed temperature needs a warm and a cool hue.
  if (r.temperature === 'mixed' && slots.length >= 2) {
    const signs = slots.map((s) => Math.sign(hueWarmth(s.h)));
    if (signs.every((s) => s === signs[0])) {
      const want = signs[0] > 0 ? COOL_POLE : WARM_POLE;
      const options = (
        multicolor ? [want] : arcs.map((a) => projectToArcs(want, [a]))
      ).filter((h) => Math.sign(hueWarmth(h)) !== signs[0]);
      if (options.length) {
        const h = options[0];
        slots[slots.length - 1] = {
          h,
          constraints: entryForHue(p, h)?.constraints ?? {},
        };
      } else {
        notes.push(
          'Mixed temperature requested, but the profile has no hue ' +
            'family on the other side of the wheel.',
        );
      }
    }
  }
  return slots;
}

// ---------------------------------------------------------------------
// 4–5. Composition and color placement
// ---------------------------------------------------------------------

const levelOrder: ChromaLevel[] = [
  'very-low',
  'low',
  'medium',
  'high',
  'very-high',
];

function chromaWindow(
  level: ChromaLevel,
  c: HueConstraints,
  treatment: Treatment,
): [number, number] {
  let [lo, hi] = chromaRanges[level];
  if (c.chromaMax) {
    hi = Math.min(hi, chromaRanges[c.chromaMax][1]);
    lo = Math.min(lo, hi - 0.05);
  }
  if (
    c.chromaMin &&
    levelOrder.indexOf(level) < levelOrder.indexOf(c.chromaMin)
  ) {
    lo = Math.max(lo, chromaRanges[c.chromaMin][0]);
    hi = Math.max(hi, lo + 0.1);
  }
  const [a, b] = treatmentChroma([lo, hi], treatment);
  // Inset so rounding cannot tip a color into the next level.
  return [a + 0.01, Math.max(a + 0.02, b - 0.015)];
}

/** Field (canvas, surface, foreground) tint chroma by chroma level. */
export const fieldTint: Record<ChromaLevel, number> = {
  'very-low': 0.006,
  low: 0.01,
  medium: 0.013,
  high: 0.015,
  'very-high': 0.015,
};

/** Target lightness for color roles by the lightness characteristic. */
export const toneTargets: Record<string, number> = {
  light: 0.8,
  medium: 0.58,
  dark: 0.45,
  mixed: 0.6,
};

interface Built {
  colors: Swatch[];
  roles: Record<PaletteRole, number>;
  hues: number[];
}

function swatchFrom(
  target: Oklch,
  position?: number,
  adjustments: Adjustment[] = [],
): Swatch {
  const { hex, oklch } = toGamutHex(target);
  return {
    hex,
    oklch,
    okhsl: hexToOkhsl(hex),
    target,
    perceptual: perceptualClass(oklch),
    position,
    adjustments,
  };
}

function buildComposition(
  p: GenerationProfile,
  r: ResolvedCharacteristics,
  rng: Rng,
  notes: string[],
): Built {
  const nearBlack = p.hueFamily.entries.some((e) => e.nearBlackAnchor);
  const frame = buildFrame(r, rng, nearBlack, notes);
  const strategy = r.accentStrategy;
  const shareAccent = strategy === 'none';
  const hueSet = buildHueSet(p, r, shareAccent ? 2 : 3, rng, notes);
  const k = hueSet.length;

  // Neutral field tint.
  let tintHue = 0;
  let tint = fieldTint[r.chroma] * rng.range(0.7, 1.3);
  if (r.temperature === 'warm') tintHue = 72 + rng.range(-10, 10);
  else if (r.temperature === 'cool') tintHue = 245 + rng.range(-10, 10);
  else if (r.temperature === 'mixed' && hueSet[0]) {
    tintHue = hueSet[0].h;
    tint *= 0.6;
  } else tint = 0.0015;
  if (p.chroma.accentsOnly) tint *= 0.3;
  const neutralAt = (l: number, scale: number, cap: number) =>
    swatchFrom({ l, c: Math.min(tint * scale, cap), h: tintHue });

  const roleSwatch: Partial<Record<PaletteRole, Swatch>> = {
    canvas: neutralAt(frame.canvas, 1, 0.02),
    surface: neutralAt(frame.surface, 1.2, 0.022),
  };

  // The accent always takes the last hue, so it differs from the
  // primary whenever the set has two or more hues. The secondary takes
  // the middle hue when there are three, else a tonal variant of the
  // primary.
  const pickHue = (role: PaletteRole): HueSlot => {
    if (k === 0) return { h: 0, constraints: {} };
    if (role === 'primary') return hueSet[0];
    if (role === 'accent') return hueSet[k - 1];
    return hueSet[k >= 3 ? 1 : 0];
  };
  const base = toneTargets[r.lightness];
  const away = r.polarity === 'light' ? -1 : 1;
  const secondaryShift = rng.sign() * rng.range(0.08, 0.14);
  const placeRole = (role: PaletteRole): Swatch => {
    const hs = pickHue(role);
    const [lo, hi] = chromaWindow(r.chroma, hs.constraints, r.treatment);
    const mid = (lo + hi) / 2;
    const isAccent = role === 'accent';
    let rel: number;
    let treatment = r.treatment;
    if (strategy === 'none') rel = rng.range(lo, mid);
    else if (strategy === 'restrained') {
      rel = isAccent ? rng.range(mid, hi) : rng.range(lo, mid);
    } else if (strategy === 'prominent') {
      // The accent must stand clearly above the other roles.
      rel = isAccent
        ? rng.range(hi - 0.15 * (hi - lo), hi)
        : rng.range(lo, lo + 0.4 * (hi - lo));
    } else if (strategy === 'multiple') rel = rng.range(mid, hi);
    else rel = clamp(mid + rng.range(-0.04, 0.04), lo, hi);

    let tone: number;
    if (strategy === 'blended') tone = base + rng.range(-0.03, 0.03);
    else if (role === 'secondary') tone = base + secondaryShift;
    else if (isAccent && strategy === 'prominent') tone = base + away * 0.15;
    else tone = base + rng.range(-0.05, 0.05);

    // Very high neutral dominance: the primary is a muted tint.
    if (role === 'primary' && r.neutralDominance === 'very-high') {
      rel = rng.range(0.04, 0.1);
      treatment = 'muted';
    }
    const res = place({
      h: hs.h,
      relChroma: rel,
      treatment,
      toneTarget: clamp(tone, 0.2, 0.92),
      jitter: rng.range(-1, 1),
      lightnessMin: hs.constraints.lightnessMin,
      lightnessMax: hs.constraints.lightnessMax,
    });
    return swatchFrom(
      { l: res.color.l, c: res.relChroma * cusp(hs.h).c, h: hs.h },
      res.u,
      res.adjustments,
    );
  };
  roleSwatch.primary = placeRole('primary');
  roleSwatch.secondary = placeRole('secondary');
  roleSwatch.accent = shareAccent ? roleSwatch.primary : placeRole('accent');

  // Neutral dominance decides which field roles carry color; the
  // profile's field strategy decides how strongly (version 3).
  const light = r.polarity === 'light';
  const soft = p.fieldColor === 'soft';
  if (r.neutralDominance === 'medium') {
    const hs = hueSet[0] ?? { h: tintHue, constraints: {} };
    const primaryRel = Math.max(
      0.12,
      roleSwatch.primary.oklch.c / Math.max(1e-6, cusp(hs.h).c),
    );
    // Soft: a pale tint (light canvas) or deep shade (dark canvas) of the
    // primary hue near the canvas. Bold: the primary at full strength,
    // kept on the canvas side so one text color works on both.
    const res = place({
      h: hs.h,
      relChroma: soft ? Math.min(primaryRel, SOFT_FIELD_CHROMA) : primaryRel,
      treatment: light ? 'clear' : 'deep',
      toneTarget: soft ? frame.surface : light ? 0.8 : 0.3,
      lightnessMin: soft
        ? frame.surface - (light ? 0.06 : 0.02)
        : light
          ? 0.72
          : 0.1,
      lightnessMax: soft
        ? frame.surface + (light ? 0.02 : 0.06)
        : light
          ? 0.98
          : 0.4,
    });
    roleSwatch.surface = swatchFrom(res.color, res.u, res.adjustments);
    if (roleSwatch.surface.perceptual !== 'chromatic') {
      notes.push(
        'Medium neutral dominance asked for a colored surface, but the ' +
          'primary hue holds little color at surface lightness.',
      );
    }
  } else if (r.neutralDominance === 'low') {
    // A colored canvas, from the hue whose cusp sits closest to the
    // canvas lightness: it holds the most color there.
    const hs = [...hueSet].sort(
      (a, b) =>
        Math.abs(cusp(a.h).l - frame.canvas) -
        Math.abs(cusp(b.h).l - frame.canvas),
    )[0] ?? { h: 0, constraints: {} };
    const [lo, hi] = chromaWindow(r.chroma, {}, r.treatment);
    const rel = soft
      ? Math.min((lo + hi) / 2, SOFT_FIELD_CHROMA)
      : (lo + hi) / 2;
    const res = place({
      h: hs.h,
      relChroma: rel,
      treatment: light ? 'clear' : 'deep',
      // A light colored canvas sits a little below the neutral range
      // (L ≈ 0.88–0.93) so low-cusp hues can still hold some color.
      toneTarget: light ? frame.canvas - 0.06 : frame.canvas,
      lightnessMin: frame.canvas - (soft ? 0.07 : 0.09),
      lightnessMax: frame.canvas + 0.05,
    });
    roleSwatch.canvas = swatchFrom(res.color, res.u, res.adjustments);
    if (roleSwatch.canvas.perceptual !== 'chromatic') {
      notes.push(
        'Low neutral dominance asked for a colored canvas, but no hue in ' +
          'the set holds much color at this canvas lightness.',
      );
    }
  }

  // Foreground (text) last: the lightest (light canvas) or darkest
  // (dark canvas) neutral that reaches the target ratio against both the
  // canvas and the surface, never below the 4.5:1 floor.
  const fgChroma = Math.min(tint * 2, 0.045);
  const canvasHex = roleSwatch.canvas!.hex;
  const surfaceHex = roleSwatch.surface!.hex;
  const fgAt = (l: number) => swatchFrom({ l, c: fgChroma, h: tintHue });
  const textRatio = (l: number) => {
    const hex = fgAt(l).hex;
    return Math.min(
      contrastRatio(hex, canvasHex),
      contrastRatio(hex, surfaceHex),
    );
  };
  const target = Math.max(frame.textRatio, TEXT_CONTRAST_FLOOR + 0.05);
  const fieldL = light
    ? Math.min(roleSwatch.canvas!.oklch.l, roleSwatch.surface!.oklch.l)
    : Math.max(roleSwatch.canvas!.oklch.l, roleSwatch.surface!.oklch.l);
  const extreme = light ? 0 : 1;
  let fgL: number;
  if (textRatio(extreme) < target) {
    fgL = extreme;
  } else {
    // Bisect between the field and the extreme; contrast rises toward
    // the extreme on this side of the field.
    let near = fieldL;
    let far = extreme;
    for (let i = 0; i < 24; i++) {
      const mid = (near + far) / 2;
      if (textRatio(mid) >= target) far = mid;
      else near = mid;
    }
    fgL = far;
  }
  if (light && nearBlack) fgL = Math.min(fgL, 0.2);
  roleSwatch.foreground = fgAt(fgL);
  const achieved = textRatio(fgL);
  if (achieved < TEXT_CONTRAST_FLOOR) {
    notes.push(
      `Text reaches only ${achieved.toFixed(1)}:1 on this canvas and ` +
        'surface; a role-specific text color would be needed.',
    );
  } else if (achieved < frame.textRatio - 0.05) {
    notes.push(
      `${r.contrast} contrast was capped at ${achieved.toFixed(1)}:1 by ` +
        'the canvas and surface.',
    );
  }

  // Merge colors too close to tell apart; roles then share them.
  const colors: Swatch[] = [];
  const roles = {} as Record<PaletteRole, number>;
  for (const role of ROLES) {
    const s = roleSwatch[role]!;
    const i = colors.findIndex(
      (c) => c.hex === s.hex || oklabDistance(c.hex, s.hex) < MERGE_DISTANCE,
    );
    if (i >= 0) roles[role] = i;
    else {
      roles[role] = colors.length;
      colors.push(s);
    }
  }
  return { colors, roles, hues: hueSet.map((x) => x.h) };
}

// ---------------------------------------------------------------------
// 6. Candidates
// ---------------------------------------------------------------------

/** Usage-weighted OKLab distance between the same roles. */
export function roleDistance(a: Palette, b: Palette): number {
  const ha = roleHexes(a);
  const hb = roleHexes(b);
  let sum = 0;
  let total = 0;
  for (const r of ROLES) {
    const w = (a.weights[r] + b.weights[r]) / 2;
    sum += w * oklabDistance(ha[r], hb[r]);
    total += w;
  }
  return sum / total;
}

/** Version-1 metric: symmetric mean nearest-color distance. */
export function nearestColorDistance(a: string[], b: string[]): number {
  const side = (x: string[], y: string[]) =>
    x.reduce((s, h) => s + Math.min(...y.map((t) => oklabDistance(h, t))), 0) /
    x.length;
  return (side(a, b) + side(b, a)) / 2;
}

export function generatePalette(
  p: GenerationProfile,
  settings: GenerationSettings,
  seed: string,
  candidateIndex: number,
  resolved: ResolvedCharacteristics,
  attempt = 0,
  extraNotes: string[] = [],
): Palette {
  const notes = [...extraNotes];
  const rng = createRng(seed, p.aestheticId, 'v2', candidateIndex, attempt);
  const built = buildComposition(p, resolved, rng, notes);
  const roleMap = Object.fromEntries(
    ROLES.map((r) => [r, built.colors[built.roles[r]].hex]),
  ) as Record<PaletteRole, string>;
  const measurement = analyzeComposition({
    roles: roleMap,
    weights: p.composition,
  });
  return {
    id: `${p.aestheticId}:${seed}:${candidateIndex}`,
    version: GENERATOR_VERSION,
    aestheticId: p.aestheticId,
    seed,
    candidateIndex,
    attempt,
    settings: { ...settings },
    resolved,
    hues: built.hues,
    colors: built.colors,
    roles: built.roles,
    weights: p.composition,
    measurement,
    conformance: checkConformance(p, settings, resolved, measurement),
    notes: [...new Set(notes)],
  };
}

export function generateCandidates(
  p: GenerationProfile,
  settings: GenerationSettings,
  seed: string,
  count = DEFAULT_CANDIDATES,
): Palette[] {
  const { combos } = selectCombinations(p, settings, seed, count);
  const distinct = new Set(combos.map((c) => JSON.stringify(c))).size;
  const extra =
    distinct < count
      ? [
          `The profile and settings allow only ${distinct} distinct ` +
            'combination(s) here; some candidates share settings.',
        ]
      : [];
  const out: Palette[] = [];
  combos.forEach((combo, i) => {
    const resolved = toResolved(combo);
    let best: Palette | null = null;
    let bestD = -1;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const pal = generatePalette(
        p,
        settings,
        seed,
        i,
        resolved,
        attempt,
        extra,
      );
      const d = out.length
        ? Math.min(...out.map((o) => roleDistance(o, pal)))
        : Infinity;
      if (d > bestD) {
        best = pal;
        bestD = d;
      }
      if (d >= DIVERSITY_DIAGNOSTIC) break;
    }
    out.push(best!);
  });
  return out;
}
