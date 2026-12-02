// Thin wrappers around culori: OKLCH for generation and measurement,
// OkHSL for designer-facing display, sRGB as the output gamut.

import {
  clampChroma,
  converter,
  differenceEuclidean,
  displayable,
  formatHex,
  wcagContrast,
} from 'culori';
import { NEUTRAL_ABSOLUTE, NEUTRAL_RELATIVE } from '../model/scales';

export interface Oklch {
  l: number;
  c: number;
  h: number;
}

export interface Okhsl {
  h: number;
  s: number;
  l: number;
}

const toOklchRaw = converter('oklch');
const toOkhslRaw = converter('okhsl');
const deltaOk = differenceEuclidean('oklab');

export function hexToOklch(hex: string): Oklch {
  const c = toOklchRaw(hex);
  if (!c) throw new Error(`Invalid color ${hex}`);
  return { l: c.l, c: c.c, h: c.h ?? 0 };
}

export function hexToOkhsl(hex: string): Okhsl {
  const c = toOkhslRaw(hex);
  if (!c) throw new Error(`Invalid color ${hex}`);
  return { h: c.h ?? 0, s: c.s, l: c.l };
}

export function isDisplayable(c: Oklch): boolean {
  return displayable({ mode: 'oklch', ...c });
}

/**
 * Maps an OKLCH color into sRGB by reducing chroma at constant lightness
 * and hue (culori's clampChroma), then formats it as hex.
 */
export function toGamutHex(c: Oklch): { hex: string; oklch: Oklch } {
  const clamped = clampChroma({ mode: 'oklch', ...c }, 'oklch');
  const hex = formatHex(clamped).toUpperCase();
  return { hex, oklch: hexToOklch(hex) };
}

export function oklabDistance(a: string, b: string): number {
  return deltaOk(a, b);
}

export function contrastRatio(a: string, b: string): number {
  return wcagContrast(a, b);
}

/** Largest in-gamut chroma at a given lightness and hue. */
export function maxChroma(l: number, h: number): number {
  let lo = 0;
  let hi = 0.4;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (isDisplayable({ l, c: mid, h })) lo = mid;
    else hi = mid;
  }
  return lo;
}

export interface Cusp {
  l: number;
  c: number;
}

const cuspCache = new Map<number, Cusp>();

/** The most chromatic in-gamut color at a hue (cached per degree). */
export function cusp(h: number): Cusp {
  const key = Math.round(((h % 360) + 360) % 360) % 360;
  const hit = cuspCache.get(key);
  if (hit) return hit;
  let best: Cusp = { l: 0.5, c: 0 };
  for (let l = 0.2; l <= 0.98; l += 0.02) {
    const c = maxChroma(l, key);
    if (c > best.c) best = { l, c };
  }
  // Refine around the coarse maximum.
  for (let l = best.l - 0.02; l <= best.l + 0.02; l += 0.004) {
    const c = maxChroma(l, key);
    if (c > best.c) best = { l, c };
  }
  cuspCache.set(key, best);
  return best;
}

/** OKLCH chroma relative to the cusp chroma of its hue, 0–1. */
export function relativeChroma(c: Oklch): number {
  const cc = cusp(c.h).c;
  return cc > 0 ? Math.min(1, c.c / cc) : 0;
}

/** Neutral test shared by the generator and the analyzer. */
export function isNeutral(c: Oklch): boolean {
  return c.c < NEUTRAL_ABSOLUTE || relativeChroma(c) < NEUTRAL_RELATIVE;
}
