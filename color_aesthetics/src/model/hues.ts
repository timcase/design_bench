// Hue families as OKLCH hue arcs, plus the vocabulary that maps the
// descriptive hue terms in the reference tables ("gold", "earth",
// "jewel tones", ...) onto base families and constraints.
//
// Arcs were calibrated against sRGB primaries (red 29°, orange 53°,
// yellow 110°, green 142°, cyan 195°, blue 264°, violet 294°,
// magenta 328°) and the representative palettes.

import type { BaseHue, HueFamilyEntry } from './types';

export interface HueArc {
  hue: BaseHue;
  label: string;
  /** Start and end in degrees; end may exceed 360 to wrap. */
  arc: [number, number];
  center: number;
}

export const hueArcs: HueArc[] = [
  { hue: 'red', label: 'Red', arc: [15, 45], center: 29 },
  { hue: 'orange', label: 'Orange', arc: [45, 78], center: 58 },
  { hue: 'yellow', label: 'Yellow', arc: [78, 122], center: 98 },
  { hue: 'green', label: 'Green', arc: [122, 175], center: 145 },
  { hue: 'cyan', label: 'Cyan', arc: [175, 235], center: 205 },
  { hue: 'blue', label: 'Blue', arc: [235, 280], center: 258 },
  { hue: 'violet', label: 'Violet', arc: [280, 325], center: 300 },
  { hue: 'pink', label: 'Pink', arc: [325, 375], center: 350 },
];

export const baseHues: BaseHue[] = hueArcs.map((a) => a.hue);

export function arcFor(hue: BaseHue): HueArc {
  const a = hueArcs.find((x) => x.hue === hue);
  if (!a) throw new Error(`Unknown hue ${hue}`);
  return a;
}

export function normalizeHue(h: number): number {
  return ((h % 360) + 360) % 360;
}

/** Signed shortest angular distance from a to b, in (-180, 180]. */
export function hueDelta(a: number, b: number): number {
  const d = normalizeHue(b - a);
  return d > 180 ? d - 360 : d;
}

export function inArc(h: number, arc: [number, number]): boolean {
  const n = normalizeHue(h);
  return (n >= arc[0] && n < arc[1]) || (n + 360 >= arc[0] && n + 360 < arc[1]);
}

export function familyOf(h: number): BaseHue {
  for (const a of hueArcs) if (inArc(h, a.arc)) return a.hue;
  return 'pink';
}

/**
 * Moves h to the nearest point inside any of the arcs, keeping a margin
 * from the arc edges so the hue still classifies cleanly after sRGB
 * rounding (low-chroma hues are unstable by several degrees).
 */
export function projectToArcs(h: number, arcs: [number, number][]): number {
  if (arcs.length === 0) return normalizeHue(h);
  let best = normalizeHue(h);
  let bestDist = Infinity;
  for (const [s, e] of arcs) {
    if (e - s >= 360) return normalizeHue(h);
    const margin = Math.min(8, (e - s) / 5);
    const lo = s + margin;
    const hi = e - margin;
    let x = normalizeHue(h);
    if (x < s) x += 360;
    if (x >= lo && x <= hi) return normalizeHue(x);
    for (const edge of [lo, hi]) {
      const d = Math.abs(hueDelta(h, edge));
      if (d < bestDist) {
        bestDist = d;
        best = edge;
      }
    }
  }
  return normalizeHue(best);
}

/**
 * Warmth of a hue, -1 (coolest, ~235°) to +1 (warmest, ~55°). Green
 * (~145°) and magenta-pink (~325°) are close to 0.
 */
export function hueWarmth(h: number): number {
  return Math.cos(((h - 55) * Math.PI) / 180);
}

export const WARM_POLE = 55;
export const COOL_POLE = 235;

export function hueTemperature(hue: BaseHue): 'warm' | 'cool' | 'neutral' {
  const w = hueWarmth(arcFor(hue).center);
  if (w > 0.3) return 'warm';
  if (w < -0.3) return 'cool';
  return 'neutral';
}

// ---------------------------------------------------------------------
// Vocabulary for hue-family terms.
// ---------------------------------------------------------------------

type EntryTemplate = Omit<HueFamilyEntry, 'term'>;

const hue = (h: BaseHue): EntryTemplate => ({
  hues: [h],
  kind: 'hue',
  constraints: {},
});

/**
 * Interpretation of every hue term used in the reference tables.
 * Descriptor terms are color descriptions rather than hue families
 * (the source notes this itself), so each is mapped to base families
 * plus constraints that keep its character.
 */
export const hueVocabulary: Record<string, EntryTemplate> = {
  red: hue('red'),
  orange: hue('orange'),
  yellow: hue('yellow'),
  green: hue('green'),
  cyan: hue('cyan'),
  blue: hue('blue'),
  violet: hue('violet'),
  pink: hue('pink'),
  teal: {
    hues: ['cyan'],
    kind: 'descriptor',
    constraints: { arc: [178, 205] },
  },
  gold: {
    hues: ['yellow'],
    kind: 'descriptor',
    constraints: {
      arc: [80, 98],
      chromaMax: 'medium',
      lightnessMin: 0.55,
      lightnessMax: 0.85,
    },
  },
  brown: {
    // v2: widened from the orange arc to 40–95° so ochre browns
    // (Earthy's #B4A276 at 88°) count as brown. See taxonomy audit.
    hues: ['orange', 'yellow'],
    kind: 'descriptor',
    constraints: { arc: [40, 95], chromaMax: 'medium', lightnessMax: 0.55 },
  },
  navy: {
    hues: ['blue'],
    kind: 'descriptor',
    constraints: { lightnessMax: 0.4 },
  },
  'midnight blue': {
    hues: ['blue'],
    kind: 'descriptor',
    constraints: { arc: [228, 270], lightnessMax: 0.35 },
  },
  earth: {
    hues: ['orange', 'yellow'],
    kind: 'descriptor',
    constraints: { arc: [40, 105], chromaMax: 'medium' },
  },
  'jewel tones': {
    hues: ['green', 'blue', 'violet', 'red'],
    kind: 'descriptor',
    constraints: { chromaMin: 'medium', lightnessMax: 0.5 },
  },
  neutrals: { hues: [], kind: 'neutral', constraints: {} },
  'warm neutrals': { hues: [], kind: 'neutral', constraints: {} },
  gray: { hues: [], kind: 'neutral', constraints: {} },
  achromatic: { hues: [], kind: 'neutral', constraints: {} },
  black: {
    hues: [],
    kind: 'neutral',
    constraints: {},
    nearBlackAnchor: true,
  },
  multicolor: {
    hues: [...baseHues],
    kind: 'multicolor',
    constraints: {},
  },
};

/** The hue arcs an entry allows, honoring a narrower descriptor arc. */
export function entryArcs(entry: HueFamilyEntry): [number, number][] {
  if (entry.constraints.arc) return [entry.constraints.arc];
  return entry.hues.map((h) => arcFor(h).arc);
}

// ---------------------------------------------------------------------
// Fuzzy family membership (v2). Hue names have soft boundaries: a hue
// near 225° reads as blue-gray when muted and cyan when vivid, and
// burgundy (14°) is called red although it sits at the red/pink edge.
// Each family's membership is 1 at its center and falls linearly to 0
// at the neighboring families' centers, so a boundary hue belongs to
// both neighbors.
// ---------------------------------------------------------------------

export function familyMembership(h: number): { hue: BaseHue; m: number }[] {
  const n = hueArcs.length;
  const x = normalizeHue(h);
  return hueArcs
    .map((a, i) => {
      const prev = hueArcs[(i - 1 + n) % n].center;
      const next = hueArcs[(i + 1) % n].center;
      const d = hueDelta(a.center, x);
      const toPrev = Math.abs(hueDelta(prev, a.center));
      const toNext = Math.abs(hueDelta(a.center, next));
      const m = d >= 0 ? 1 - d / toNext : 1 + d / toPrev;
      return { hue: a.hue, m: Math.max(0, m) };
    })
    .filter((e) => e.m > 0)
    .sort((p, q) => q.m - p.m);
}

/** Families a hue belongs to with membership of at least `min`. */
export function familiesOf(h: number, min = 0.25): BaseHue[] {
  return familyMembership(h)
    .filter((e) => e.m >= min)
    .map((e) => e.hue);
}
