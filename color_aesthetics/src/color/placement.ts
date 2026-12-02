// Gamut-aware placement of a chromatic color.
//
// For a hue h and a requested relative chroma r (fraction of the hue's
// cusp chroma), sRGB can show that chroma only within a lightness band
// [lo, hi] that contains the cusp lightness Lc. Below Lc a color is a
// shade (mixed toward black); above it, a tint (mixed toward white).
//
// Position u is measured from the hue's own cusp, so it means the same
// thing for every hue:
//   u = -1  darkest feasible shade (lo)
//   u =  0  the cusp's lightness (purest color at this chroma)
//   u = +1  lightest feasible tint (hi)
// A linear position across [lo, hi] does not work: for light-cusp hues
// such as yellow almost the whole band is shade, so "the lower half"
// would still produce olive. (Found by scripts/feasibility.ts.)
//
// A treatment restricts u and the chroma range:
//   clear   u -0.15…1.00  pure colors and tints
//   muted   u -0.30…0.60  tones near the cusp; lower 60% of chroma
//   deep    u -1.00…-0.20 shades
//   earthy  u -0.85…-0.10 muted shades; lower 60% of chroma
//
// No hue is special-cased. Yellow lands light under "clear" because its
// cusp is light (L ≈ 0.97), and becomes olive only under deep or earthy,
// where shades are intended.

import type { Treatment } from '../model/types';
import { cusp, maxChroma, toGamutHex, type Oklch } from './space';

export const treatmentWindows: Record<
  Treatment,
  { u: [number, number]; chromaShare: [number, number] }
> = {
  clear: { u: [-0.15, 1], chromaShare: [0, 1] },
  muted: { u: [-0.3, 0.6], chromaShare: [0, 0.6] },
  deep: { u: [-1, -0.2], chromaShare: [0, 1] },
  earthy: { u: [-0.85, -0.1], chromaShare: [0, 0.6] },
};

/** Narrows a chroma level's relative-chroma range by treatment. */
export function treatmentChroma(
  range: readonly [number, number],
  treatment: Treatment,
): [number, number] {
  const [a, b] = treatmentWindows[treatment].chromaShare;
  const w = range[1] - range[0];
  return [range[0] + a * w, range[0] + b * w];
}

/** Lightness band in which chroma `c` is displayable at hue `h`. */
export function feasibleBand(h: number, c: number): [number, number] | null {
  const cp = cusp(h);
  if (c > cp.c) return null;
  if (c <= 0) return [0, 1];
  // maxChroma rises from L=0 to the cusp and falls to L=1.
  let lo = 0;
  let hi = cp.l;
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2;
    if (maxChroma(mid, h) >= c) hi = mid;
    else lo = mid;
  }
  const bandLo = hi;
  lo = cp.l;
  hi = 1;
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2;
    if (maxChroma(mid, h) >= c) lo = mid;
    else hi = mid;
  }
  return [bandLo, lo];
}

export interface PlacementRequest {
  h: number;
  /** Requested relative chroma, 0–1. */
  relChroma: number;
  treatment: Treatment;
  /** Preferred OKLCH lightness (the palette's tone target). */
  toneTarget?: number;
  /** Seeded jitter in [-1, 1], spread within the treatment window. */
  jitter?: number;
  /** Hard lightness limits from a hue term (e.g. navy L ≤ 0.40). */
  lightnessMin?: number;
  lightnessMax?: number;
}

export type Adjustment =
  'tone-clamped' | 'chroma-reduced' | 'limit-clamped' | 'gamut-mapped';

export interface Placement {
  color: Oklch;
  hex: string;
  band: [number, number];
  /** Position used: -1 shade edge, 0 cusp lightness, +1 tint edge. */
  u: number;
  relChroma: number;
  adjustments: Adjustment[];
}

/** Lightness at cusp-relative position u within a band. */
export function lightnessAt(
  u: number,
  band: [number, number],
  lc: number,
): number {
  return u < 0 ? lc + u * (lc - band[0]) : lc + u * (band[1] - lc);
}

/** Inverse of lightnessAt. */
export function positionOf(
  l: number,
  band: [number, number],
  lc: number,
): number {
  if (l < lc) return lc - band[0] > 1e-6 ? (l - lc) / (lc - band[0]) : 0;
  return band[1] - lc > 1e-6 ? (l - lc) / (band[1] - lc) : 0;
}

export function place(req: PlacementRequest): Placement {
  const cp = cusp(req.h);
  const win = treatmentWindows[req.treatment].u;
  const adjustments: Adjustment[] = [];
  const lMin = req.lightnessMin ?? 0;
  const lMax = req.lightnessMax ?? 1;
  let r = Math.min(1, Math.max(0, req.relChroma));

  // Reduce chroma until the treatment window meets the hue-term limits.
  let band: [number, number] = [cp.l, cp.l];
  for (let step = 0; step < 12; step++) {
    band = feasibleBand(req.h, r * cp.c) ?? [cp.l, cp.l];
    const wLo = lightnessAt(win[0], band, cp.l);
    const wHi = lightnessAt(win[1], band, cp.l);
    if (wHi >= lMin && wLo <= lMax) break;
    r *= 0.8;
    if (!adjustments.includes('chroma-reduced')) {
      adjustments.push('chroma-reduced');
    }
  }

  let u = (win[0] + win[1]) / 2;
  if (req.toneTarget !== undefined) {
    const want = positionOf(req.toneTarget, band, cp.l);
    if (want < win[0] - 1e-6 || want > win[1] + 1e-6) {
      adjustments.push('tone-clamped');
    }
    u = Math.min(win[1], Math.max(win[0], want));
  }
  if (req.jitter) {
    const reach = (win[1] - win[0]) * 0.25;
    u = Math.min(win[1], Math.max(win[0], u + req.jitter * reach));
  }

  let l = lightnessAt(u, band, cp.l);
  if (l < lMin || l > lMax) {
    l = Math.min(lMax, Math.max(lMin, l));
    adjustments.push('limit-clamped');
  }
  const target: Oklch = { l, c: r * cp.c, h: req.h };
  const { hex, oklch } = toGamutHex(target);
  if (oklch.c < target.c - 0.01) adjustments.push('gamut-mapped');
  return {
    color: oklch,
    hex,
    band,
    u: positionOf(l, band, cp.l),
    relChroma: r,
    adjustments,
  };
}

/**
 * Diagnostic: a clearly chromatic shade well below the cusp, in the
 * orange to yellow-green range (55–135°). These hues change their color
 * name when darkened (orange to brown, yellow to olive), unlike blue
 * (navy) or green (forest). They are intended under deep and earthy
 * treatments and usually unintended elsewhere. Same definition as the
 * phase-1 analysis, so the rates are comparable.
 */
export function isLightHueShade(c: Oklch, relChroma: number): boolean {
  const cp = cusp(c.h);
  return c.h >= 55 && c.h <= 135 && c.l < cp.l - 0.25 && relChroma >= 0.2;
}
