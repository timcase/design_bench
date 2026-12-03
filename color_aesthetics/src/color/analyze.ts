// Measures a palette composition against the characteristic
// definitions (version 2, see docs/generation.md):
//
//   lightness    canvas polarity plus the tone of the color roles
//   contrast     canvas to foreground lightness distance
//   chroma       most colorful color role (relative chroma)
//   neutral dom. usage-weighted share of functionally neutral roles
//   temperature  neutral-field warmth and chromatic warmth, separately
//   hue          chroma-aware hue clusters of non-neutral colors
//
// Reference palettes have no roles; inferRoles() assigns them with a
// documented heuristic, so reference measurements are approximate.

import { familiesOf, hueDelta, hueWarmth, normalizeHue } from '../model/hues';
import { classify } from '../model/scales';
import type {
  AccentStrategy,
  BaseHue,
  ChromaLevel,
  CompositionWeights,
  ContrastLevel,
  HueDiversity,
  HueHarmony,
  LightnessLevel,
  NeutralDominance,
  PaletteRole,
  Temperature,
} from '../model/types';
import {
  colorRoles,
  fieldRoles,
  isFunctionallyNeutral,
  perceptualClass,
  type PerceptualClass,
} from './neutrality';
import { isLightHueShade } from './placement';
import { contrastRatio, hexToOklch, relativeChroma, type Oklch } from './space';

export const ROLES: PaletteRole[] = [
  'canvas',
  'surface',
  'foreground',
  'primary',
  'secondary',
  'accent',
];

export interface CompositionInput {
  roles: Record<PaletteRole, string>;
  weights: CompositionWeights;
}

export interface HueCluster {
  hue: number;
  /** Usage weight of the colors in the cluster. */
  weight: number;
  families: BaseHue[];
  warmth: number;
}

export interface Measurement {
  perceptual: Record<PaletteRole, PerceptualClass>;
  functionalNeutral: Record<PaletteRole, boolean>;
  neutralShare: number;
  neutralDominance: NeutralDominance;
  canvasL: number;
  canvasPolarity: 'light' | 'medium' | 'dark';
  /** Usage-weighted mean lightness of the color roles. */
  toneL: number;
  lightness: Exclude<LightnessLevel, 'mixed'>;
  deltaL: number;
  /** Classified from the weaker text pairing (WCAG ratio, version 3). */
  contrast: ContrastLevel;
  /** WCAG 2 ratio, canvas to foreground. */
  canvasForegroundRatio: number;
  /** WCAG 2 ratio, surface to foreground. */
  surfaceForegroundRatio: number;
  /** The lower of the two: text is intended on canvas and surface. */
  textContrastMin: number;
  maxRelativeChroma: number;
  chroma: ChromaLevel;
  fieldWarmth: number;
  chromaticWarmth: number;
  fieldTemperature: 'warm' | 'cool' | 'neutral';
  chromaticTemperature: Temperature;
  temperature: Temperature;
  hueClusters: HueCluster[];
  hueDiversity: HueDiversity;
  hueHarmony: HueHarmony;
  accentStrategy: AccentStrategy;
  /** Distinct colors in the composition. */
  distinctColors: number;
  /** Color roles that are dark shades of light-cusp hues (diagnostic). */
  lightHueShades: number;
  /** Neutral canvas with mid lightness (diagnostic). */
  drabCanvas: boolean;
}

const CLUSTER_DH = 25;
const CLUSTER_DE = 0.02;

/** Chroma-aware hue difference ΔH in OKLab units. */
export function hueDifference(a: Oklch, b: Oklch): number {
  const dh = (Math.abs(hueDelta(a.h, b.h)) * Math.PI) / 180;
  return 2 * Math.sqrt(a.c * b.c) * Math.sin(dh / 2);
}

/**
 * Groups non-neutral colors into hue clusters. Two colors share a
 * cluster when their hue angles are within 25°, or when their
 * chroma-aware hue difference is too small to see (ΔH < 0.03), which
 * keeps muted tonal steps of one hue together.
 */
export function clusterColors(
  items: { c: Oklch; weight: number }[],
): HueCluster[] {
  const sorted = items
    .filter((x) => perceptualClass(x.c) !== 'neutral')
    .sort((p, q) => normalizeHue(p.c.h) - normalizeHue(q.c.h));
  const groups: { c: Oklch; weight: number }[][] = [];
  for (const it of sorted) {
    const g = groups.find((grp) =>
      grp.some(
        (o) =>
          Math.abs(hueDelta(o.c.h, it.c.h)) < CLUSTER_DH ||
          hueDifference(o.c, it.c) < CLUSTER_DE,
      ),
    );
    if (g) g.push(it);
    else groups.push([it]);
  }
  return groups.map((g) => {
    const w = g.reduce((s, x) => s + x.weight * x.c.c, 0) || 1;
    const x = g.reduce(
      (s, i) => s + i.weight * i.c.c * Math.cos((i.c.h * Math.PI) / 180),
      0,
    );
    const y = g.reduce(
      (s, i) => s + i.weight * i.c.c * Math.sin((i.c.h * Math.PI) / 180),
      0,
    );
    const hue = normalizeHue((Math.atan2(y / w, x / w) * 180) / Math.PI);
    return {
      hue,
      weight: g.reduce((s, i) => s + i.weight, 0),
      families: familiesOf(hue),
      warmth: hueWarmth(hue),
    };
  });
}

export function classifyHarmony(clusters: HueCluster[]): HueHarmony {
  if (clusters.length === 0) return 'achromatic';
  if (clusters.length === 1) return 'monochromatic';
  const hs = clusters.map((c) => c.hue);
  const n = hs.length;
  const d = (i: number, j: number) => Math.abs(hueDelta(hs[i], hs[j]));
  const pairs: [number, number][] = [];
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) pairs.push([i, j]);
  const fam = new Set(clusters.map((c) => c.families[0]));
  if (fam.has('red') && fam.has('yellow') && fam.has('blue')) {
    return 'primary';
  }
  // The smallest arc covering all hues.
  const sorted = [...hs].sort((a, b) => a - b);
  const gaps = sorted.map((h, i) =>
    i === 0 ? sorted[0] + 360 - sorted[n - 1] : h - sorted[i - 1],
  );
  const span = 360 - Math.max(...gaps);
  if (span <= 75) return 'analogous';
  // Spectral: three or more hues stepping evenly along an arc.
  const inner = gaps.filter((g) => g !== Math.max(...gaps));
  if (n >= 3 && span <= 200 && inner.every((g) => g >= 25 && g <= 70)) {
    return 'spectral';
  }
  // Complementary, including split and near-complement neighbors.
  const comp = pairs.find(([i, j]) => d(i, j) >= 150);
  if (comp) {
    const others = hs.map((_, k) => k).filter((k) => !comp.includes(k));
    if (others.every((k) => Math.min(d(k, comp[0]), d(k, comp[1])) <= 45)) {
      return 'complementary';
    }
  }
  if (n === 3 && pairs.every(([i, j]) => d(i, j) >= 95 && d(i, j) <= 145)) {
    return 'triadic';
  }
  return 'mixed';
}

/**
 * Approximate accent strategy from the color roles:
 *   none        accent shares the primary, or carries almost no color
 *   blended     two or more hues at similar lightness and chroma
 *   prominent   the accent is clearly more colorful than the other roles
 *   multiple    two or more distinct hues at similar chroma
 *   restrained  otherwise
 */
function classifyAccent(
  roles: Record<PaletteRole, Oklch>,
  shared: (a: PaletteRole, b: PaletteRole) => boolean,
): AccentStrategy {
  const rel = (r: PaletteRole) => relativeChroma(roles[r]);
  if (shared('accent', 'primary') || rel('accent') < 0.1) return 'none';
  const rs = colorRoles.map(rel);
  const ls = colorRoles.map((r) => roles[r].l);
  const lSpread = Math.max(...ls) - Math.min(...ls);
  const cSpread = Math.max(...rs) - Math.min(...rs);
  const distinct = clusterColors(
    colorRoles.map((r) => ({ c: roles[r], weight: 1 })),
  ).length;
  if (distinct >= 2 && lSpread < 0.12 && cSpread < 0.15) return 'blended';
  const others = Math.max(rel('primary'), rel('secondary'));
  if (rel('accent') >= 0.4 && rel('accent') >= others + 0.1) {
    return 'prominent';
  }
  // Multiple: two or more distinct hues at similar strength, judged
  // relative to the palette's strongest color so muted palettes qualify.
  if (distinct >= 2 && cSpread < 0.15) return 'multiple';
  return 'restrained';
}

export function analyzeComposition(input: CompositionInput): Measurement {
  const ok = Object.fromEntries(
    ROLES.map((r) => [r, hexToOklch(input.roles[r])]),
  ) as Record<PaletteRole, Oklch>;
  const w = input.weights;
  const maxC = Math.max(...ROLES.map((r) => ok[r].c));
  const shared = (a: PaletteRole, b: PaletteRole) =>
    input.roles[a] === input.roles[b];

  const perceptual = Object.fromEntries(
    ROLES.map((r) => [r, perceptualClass(ok[r])]),
  ) as Record<PaletteRole, PerceptualClass>;
  const functionalNeutral = Object.fromEntries(
    ROLES.map((r) => [r, isFunctionallyNeutral(r, ok[r], maxC)]),
  ) as Record<PaletteRole, boolean>;
  const neutralShare = ROLES.filter((r) => functionalNeutral[r]).reduce(
    (s, r) => s + w[r],
    0,
  );

  const canvasL = ok.canvas.l;
  const canvasPolarity =
    canvasL >= 0.82 ? 'light' : canvasL < 0.42 ? 'dark' : 'medium';
  const cw = colorRoles.reduce((s, r) => s + w[r], 0) || 1;
  const toneL = colorRoles.reduce((s, r) => s + w[r] * ok[r].l, 0) / cw;
  let lightness: Exclude<LightnessLevel, 'mixed'>;
  if (canvasPolarity === 'dark') lightness = 'dark';
  else if (canvasPolarity === 'medium') lightness = 'medium';
  else lightness = toneL >= 0.72 ? 'light' : 'medium';

  const deltaL = Math.abs(ok.canvas.l - ok.foreground.l);
  const canvasFg = contrastRatio(input.roles.canvas, input.roles.foreground);
  const surfaceFg = contrastRatio(input.roles.surface, input.roles.foreground);

  // Chroma is a property of the chromatic colors, so take the most
  // colorful role that is not functionally neutral.
  const chromaticRoles = ROLES.filter((r) => !functionalNeutral[r]);
  const maxRel = chromaticRoles.length
    ? Math.max(...chromaticRoles.map((r) => relativeChroma(ok[r])))
    : Math.max(...ROLES.map((r) => relativeChroma(ok[r])));

  // Temperature: the neutral field and the chromatic colors separately.
  const strength = (c: Oklch) => Math.min(1, c.c / 0.04);
  const fw = fieldRoles.reduce((s, r) => s + w[r], 0);
  const fieldWarmth =
    fieldRoles.reduce(
      (s, r) => s + w[r] * hueWarmth(ok[r].h) * strength(ok[r]),
      0,
    ) / fw;
  const unique = new Map<string, { c: Oklch; weight: number }>();
  for (const r of ROLES) {
    if (functionalNeutral[r]) continue;
    const e = unique.get(input.roles[r]);
    if (e) e.weight += w[r];
    else unique.set(input.roles[r], { c: ok[r], weight: w[r] });
  }
  const clusters = clusterColors([...unique.values()]);
  const chromWeight = clusters.reduce((s, c) => s + c.weight, 0);
  const warmShare =
    clusters.filter((c) => c.warmth > 0.3).reduce((s, c) => s + c.weight, 0) /
    (chromWeight || 1);
  const coolShare =
    clusters.filter((c) => c.warmth < -0.3).reduce((s, c) => s + c.weight, 0) /
    (chromWeight || 1);
  const chromaticWarmth = chromWeight
    ? clusters.reduce((s, c) => s + c.weight * c.warmth, 0) / chromWeight
    : 0;
  const sign = (x: number, t: number) =>
    x > t ? 'warm' : x < -t ? 'cool' : 'neutral';
  const fieldTemperature = sign(fieldWarmth, 0.1) as
    'warm' | 'cool' | 'neutral';
  const chromaticTemperature: Temperature = !chromWeight
    ? 'neutral'
    : warmShare >= 0.25 && coolShare >= 0.25
      ? 'mixed'
      : (sign(chromaticWarmth, 0.15) as Temperature);
  const temperature: Temperature =
    chromaticTemperature === 'mixed'
      ? 'mixed'
      : (sign(0.5 * fieldWarmth + 0.5 * chromaticWarmth, 0.1) as Temperature);

  const distinctColors = new Set(Object.values(input.roles)).size;
  const lightHueShades = colorRoles.filter(
    (r) =>
      perceptual[r] === 'chromatic' &&
      isLightHueShade(ok[r], relativeChroma(ok[r])),
  ).length;

  return {
    perceptual,
    functionalNeutral,
    neutralShare,
    neutralDominance: classifyNeutralShare(neutralShare),
    canvasL,
    canvasPolarity,
    toneL,
    lightness,
    deltaL,
    // Text sits on both canvas and surface, so contrast is classified on
    // the weaker pairing, the same quantity the generator targets.
    contrast: classify.contrastRatio(Math.min(canvasFg, surfaceFg)),
    canvasForegroundRatio: canvasFg,
    surfaceForegroundRatio: surfaceFg,
    textContrastMin: Math.min(canvasFg, surfaceFg),
    maxRelativeChroma: maxRel,
    chroma: classify.chroma(maxRel),
    fieldWarmth,
    chromaticWarmth,
    fieldTemperature,
    chromaticTemperature,
    temperature,
    hueClusters: clusters,
    hueDiversity: classify.hueClusters(clusters.length),
    hueHarmony: classifyHarmony(clusters),
    accentStrategy: classifyAccent(ok, shared),
    distinctColors,
    lightHueShades,
    drabCanvas:
      perceptual.canvas !== 'chromatic' && canvasL > 0.45 && canvasL < 0.82,
  };
}

export function classifyNeutralShare(share: number): NeutralDominance {
  if (share >= 0.82) return 'very-high';
  if (share >= 0.62) return 'high';
  if (share >= 0.4) return 'medium';
  return 'low';
}

/**
 * Heuristic roles for an unlabeled palette (the references):
 *   canvas      the lightest color if it is light (L ≥ 0.85) and not
 *               strongly chromatic; else the darkest if dark (L ≤ 0.30);
 *               else the lightest
 *   foreground  the color farthest in lightness from the canvas
 *   surface     the least chromatic remaining color if it is not
 *               chromatic; otherwise it shares the canvas
 *   primary, secondary, accent
 *               remaining colors by descending chroma; missing roles
 *               share the primary
 */
/**
 * Characteristics a reference palette cannot show. Four unlabeled,
 * equally weighted swatches say nothing about how much area neutrals
 * cover, and inferRoles() runs out of colors before it reaches the
 * accent, so it reuses the primary and every reference reads "none".
 */
export const unmeasurableFromReference = [
  'accentStrategy',
  'neutralDominance',
] as const;

export function inferRoles(hexes: string[]): Record<PaletteRole, string> {
  const cs = hexes.map((hex) => ({ hex, c: hexToOklch(hex) }));
  const byL = [...cs].sort((a, b) => b.c.l - a.c.l);
  const lightest = byL[0];
  const darkest = byL[byL.length - 1];
  const canvas =
    lightest.c.l >= 0.85 && relativeChroma(lightest.c) < 0.25
      ? lightest
      : darkest.c.l <= 0.3
        ? darkest
        : lightest;
  const rest1 = cs.filter((x) => x !== canvas);
  const foreground = rest1.reduce((a, b) =>
    Math.abs(b.c.l - canvas.c.l) > Math.abs(a.c.l - canvas.c.l) ? b : a,
  );
  let rest = rest1.filter((x) => x !== foreground);
  const leastChromatic = [...rest].sort((a, b) => a.c.c - b.c.c)[0];
  let surface = canvas;
  if (leastChromatic && perceptualClass(leastChromatic.c) !== 'chromatic') {
    surface = leastChromatic;
    rest = rest.filter((x) => x !== leastChromatic);
  }
  const byChroma = [...rest].sort((a, b) => b.c.c - a.c.c);
  const primary = byChroma[0] ?? foreground;
  const secondary = byChroma[1] ?? primary;
  const accent = byChroma[2] ?? primary;
  return {
    canvas: canvas.hex,
    surface: surface.hex,
    foreground: foreground.hex,
    primary: primary.hex,
    secondary: secondary.hex,
    accent: accent.hex,
  };
}
