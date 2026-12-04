// Tonal scales in OKHSL with contrast built into the step numbers.
//
// Based on Matt Ström-Awn's "Generating color palettes", with these
// changes:
// 1. Lightness is found by searching for the OKHSL lightness whose real
//    sRGB luminance hits the target, so the contrast promise holds for
//    saturated colors too.
// 2. Every scale is built around a given color (its anchor). Hue stays
//    at the anchor's hue; saturation peaks at the anchor and tapers
//    toward white and black.
// 3. Hue and saturation are keyed on luminance, not on the step number,
//    so an anchor reappears exactly in both light and dark mode.
// 4. Anchors are snapped onto token steps without breaking contrast.
// 5. White and black can be any pair of colors. Step 0 is the page
//    background (white in light mode, black in dark mode) and step 100
//    the other end. The contrast between them sets how many steps apart
//    two colors must be to reach 4.5:1.

import {
  clampRgb,
  converter,
  formatHex,
  wcagContrast,
  wcagLuminance,
} from 'culori';
import { monotoneCubic, type Curve } from './interpolate.ts';

const toRgb = converter('rgb');
const toOkhsl = converter('okhsl');

/** Highest step: the opposite end of the scale from the background. */
export const MAX_STEP = 100;

/** WCAG AA contrast for body text. */
export const AA_RATIO = 4.5;

/** Token steps are multiples of this. */
export const STEP_SIZE = 5;

/** Extra steps of contrast kept beyond the exact AA distance, so hex
 * rounding never pulls a pair below 4.5:1. */
const MIN_MARGIN = 0.5;

/** Part of that margin reserved for rounding; the rest lets an anchor
 * move slightly toward its contrast partners when snapped. */
const ROUNDING_MARGIN = 0.25;

/** Scales hue and saturation curves by luminance. Any fixed value works;
 * it only has to be the same for anchors and the colors built from them. */
const KEY_K = 3.04;

export type Mode = 'light' | 'dark';

/** The two ends every scale runs between. */
export interface Range {
  white: string;
  black: string;
  whiteY: number;
  blackY: number;
  /** Contrast growth per unit of normalized step: e^k is the contrast
   * between white and black. */
  k: number;
  /** Steps apart that always reach 4.5:1: 50 for pure white and black,
   * more for softer pairs. */
  aaDistance: number;
  /** How far (in steps) an anchor may move toward its contrast partners
   * when snapped. */
  tolerance: number;
}

/** Where a scale is drawn: which ends, and which end is the background. */
export interface Context {
  range: Range;
  mode: Mode;
}

export function makeRange(white = '#ffffff', black = '#000000'): Range {
  const whiteY = wcagLuminance(white);
  const blackY = wcagLuminance(black);
  const contrast = (whiteY + 0.05) / (blackY + 0.05);
  if (contrast <= AA_RATIO) {
    throw new Error(
      `white ${white} and black ${black} have only ` +
        `${contrast.toFixed(2)}:1 contrast; 4.5:1 is impossible`,
    );
  }
  const k = Math.log(contrast);
  const exact = (MAX_STEP * Math.log(AA_RATIO)) / k;
  const aaDistance =
    Math.ceil((exact + MIN_MARGIN) / STEP_SIZE) * STEP_SIZE;
  if (aaDistance > MAX_STEP) {
    throw new Error(
      `white ${white} and black ${black} are too close: steps would ` +
        `need to be ${aaDistance} apart`,
    );
  }
  return {
    white: white.toLowerCase(),
    black: black.toLowerCase(),
    whiteY,
    blackY,
    k,
    aaDistance,
    tolerance: aaDistance - exact - ROUNDING_MARGIN,
  };
}

/** Pure white and pure black. */
export const DEFAULT_RANGE = makeRange();

export function background(ctx: Context): string {
  return ctx.mode === 'light' ? ctx.range.white : ctx.range.black;
}

export function farEnd(ctx: Context): string {
  return ctx.mode === 'light' ? ctx.range.black : ctx.range.white;
}

export interface FamilySpec {
  name: string;
  /** Colors the scale must pass through exactly. One color is the norm;
   * several colors fit one curve through all of them. */
  anchors: string[];
  /** Multiplies the saturation curve (1 = as given). */
  saturationScale?: number;
}

export interface Anchor {
  hex: string;
  /** Luminance key, 0 at pure white to about 1 at pure black. */
  u: number;
  h: number;
  s: number;
}

export interface Family {
  spec: FamilySpec;
  anchors: Anchor[];
  hue: Curve;
  saturation: Curve;
}

export interface Swatch {
  step: number;
  /** Where on the contrast scale this step's color actually sits. Equals
   * step except near a snapped anchor, where steps are respaced. */
  position: number;
  hex: string;
  h: number;
  s: number;
  l: number;
  contrast: number;
  /** True when this step holds an anchor color exactly. */
  anchor: boolean;
}

export interface Placement {
  hex: string;
  /** Where the anchor naturally falls, in step units. */
  position: number;
  /** The token step it was snapped to, or null if no step is safe. */
  step: number | null;
}

/** Luminance key used by hue and saturation curves: 0 at pure white,
 * about 1 at pure black, whatever the palette's own white and black. */
export function positionOf(Y: number): number {
  return Math.log((1 + 0.05) / (Y + 0.05)) / KEY_K;
}

/** Target luminance at a step (0–MAX_STEP, fractions allowed). */
export function targetY(step: number, ctx: Context): number {
  const { whiteY, blackY, k } = ctx.range;
  const ratio = Math.exp((k * step) / MAX_STEP);
  const Y =
    ctx.mode === 'light'
      ? (whiteY + 0.05) / ratio - 0.05
      : ratio * (blackY + 0.05) - 0.05;
  return Math.min(1, Math.max(0, Y));
}

/** Step at which a color of luminance Y appears. */
export function stepOf(Y: number, ctx: Context): number {
  const { whiteY, blackY, k } = ctx.range;
  const ratio =
    ctx.mode === 'light'
      ? (whiteY + 0.05) / (Y + 0.05)
      : (Y + 0.05) / (blackY + 0.05);
  return (Math.log(ratio) / k) * MAX_STEP;
}

/** The color at a light-mode step with a given OKHSL hue and saturation.
 * Used to create anchors for scales that have no brand color. */
export function colorAtStep(
  h: number,
  s: number,
  step: number,
  range: Range = DEFAULT_RANGE,
): string {
  const Y = targetY(step, { range, mode: 'light' });
  const l = solveLightness(h, s, Y);
  return formatHex(clampRgb(toRgb({ mode: 'okhsl', h, s, l })));
}

export function buildFamily(spec: FamilySpec): Family {
  if (spec.anchors.length === 0) {
    throw new Error(`${spec.name}: at least one anchor is required`);
  }
  const anchors = spec.anchors
    .map((hex) => {
      const c = toOkhsl(hex);
      if (!c) throw new Error(`${spec.name}: cannot parse ${hex}`);
      return {
        hex: hex.toLowerCase(),
        u: positionOf(wcagLuminance(hex)),
        h: c.h ?? 0,
        s: c.s,
      };
    })
    .sort((a, b) => a.u - b.u);

  const scale = spec.saturationScale ?? 1;
  let hue: Curve;
  let saturation: Curve;
  if (anchors.length === 1) {
    const [a] = anchors;
    hue = (u) => a.h + warmDrift(a.h, u, a.u);
    saturation = (u) => a.s * taper(u, a.u);
  } else {
    const xs = anchors.map((a) => a.u);
    hue = monotoneCubic(xs, unwrapHues(anchors.map((a) => a.h)));
    saturation = monotoneCubic(
      xs,
      anchors.map((a) => a.s),
    );
  }
  return {
    spec,
    anchors,
    hue: (u) => mod360(hue(u)),
    saturation: (u) => clamp01(saturation(u) * scale),
  };
}

/** Most hue shift, in degrees, from the anchor down to black. */
export const WARM_DRIFT = 40;

/** Hue shift for a single-color scale at position u. Yellows darkened at
 * a fixed hue turn olive; real yellow and amber scales lean toward
 * orange as they darken. So hues near yellow drift toward orange below
 * the anchor, by up to WARM_DRIFT at black. Other hues do not drift. */
export function warmDrift(h: number, u: number, anchorU: number): number {
  if (u <= anchorU) return 0;
  return -WARM_DRIFT * warmth(h) * ((u - anchorU) / (1 - anchorU));
}

/** 1 at yellow (OKHSL hue 95), fading to 0 at orange-red (50) and at
 * yellow-green (115). */
export function warmth(h: number): number {
  const d = mod360(h) - 95;
  const w = d < 0 ? 1 + d / 45 : 1 - d / 20;
  return clamp01(w);
}

/** 1 at the peak, falling as a half parabola to 0 at white and black. */
export function taper(u: number, peak: number): number {
  const span = u < peak ? peak : 1 - peak;
  if (span < 1e-6) return 1;
  return Math.max(0, 1 - ((u - peak) / span) ** 2);
}

/** The color whose luminance is Y, styled by the family's curves. */
export function colorAtLuminance(family: Family, Y: number) {
  const u = positionOf(Y);
  const h = family.hue(u);
  const s = family.saturation(u);
  const l = solveLightness(h, s, Y);
  const hex = formatHex(clampRgb(toRgb({ mode: 'okhsl', h, s, l })));
  return { hex, h, s, l };
}

/** One generated swatch at a step (fractions allowed). Step 0 is the
 * background and MAX_STEP the far end, exactly. */
export function swatchAt(
  family: Family,
  step: number,
  ctx: Context,
): Swatch {
  if (step === 0 || step === MAX_STEP) {
    return fixedSwatch(step === 0 ? background(ctx) : farEnd(ctx), step, ctx);
  }
  const c = colorAtLuminance(family, targetY(step, ctx));
  return {
    step,
    position: step,
    ...c,
    contrast: wcagContrast(c.hex, background(ctx)),
    anchor: false,
  };
}

/** Generated swatches only, without snapping anchors onto steps. */
export function generateScale(
  family: Family,
  steps: number[],
  ctx: Context,
): Swatch[] {
  return steps.map((st) => swatchAt(family, st, ctx));
}

/** Token swatches with each anchor snapped onto the nearest step that
 * keeps every contrast guarantee.
 *
 * With one anchor, the steps on the anchor's partner-free side are
 * respaced so the anchor's step lands exactly on the anchor. Without
 * that, the step next to the anchor could come out nearly identical to
 * it. Respacing that side only widens the gap to each step's partners,
 * so no contrast pair gets worse. Families with several anchors fall
 * back to replacing the snapped steps outright. */
export function tokenScale(
  family: Family,
  steps: number[],
  ctx: Context,
): { swatches: Swatch[]; placements: Placement[] } {
  if (family.anchors.length === 1) {
    return singleAnchorScale(family, steps, ctx);
  }
  const swatches = generateScale(family, steps, ctx);
  const placements = family.anchors.map((a) => {
    const position = stepOf(wcagLuminance(a.hex), ctx);
    const taken = swatches.filter((s) => s.anchor).map((s) => s.step);
    const step = snapStep(position, steps, snapOptions(ctx, taken));
    if (step !== null) {
      swatches[steps.indexOf(step)] = {
        ...fixedSwatch(a.hex, step, ctx),
        position,
        anchor: true,
      };
    }
    return { hex: a.hex, position, step };
  });
  return { swatches, placements };
}

function singleAnchorScale(
  family: Family,
  steps: number[],
  ctx: Context,
): { swatches: Swatch[]; placements: Placement[] } {
  const [a] = family.anchors;
  const p = stepOf(wcagLuminance(a.hex), ctx);
  const snapped = snapStep(p, steps, snapOptions(ctx));
  const placements = [{ hex: a.hex, position: p, step: snapped }];
  if (snapped === null) {
    return { swatches: generateScale(family, steps, ctx), placements };
  }
  const s = snapped;
  const warp = (t: number) => {
    if (p < s && t <= s) return (t * p) / s;
    if (p > s && t >= s) return p + ((t - s) * (MAX_STEP - p)) / (MAX_STEP - s);
    return t;
  };
  const swatches = steps.map((t) => {
    if (t === s) {
      return { ...fixedSwatch(a.hex, t, ctx), position: p, anchor: true };
    }
    return { ...swatchAt(family, warp(t), ctx), step: t };
  });
  return { swatches, placements };
}

/** A swatch holding a given color as is. */
function fixedSwatch(hex: string, step: number, ctx: Context): Swatch {
  const c = toOkhsl(hex)!;
  return {
    step,
    position: step,
    hex,
    h: c.h ?? 0,
    s: c.s,
    l: c.l,
    contrast: wcagContrast(hex, background(ctx)),
    anchor: false,
  };
}

function snapOptions(ctx: Context, taken: number[] = []): SnapOptions {
  return {
    taken,
    aaDistance: ctx.range.aaDistance,
    tolerance: ctx.range.tolerance,
  };
}

export interface SnapOptions {
  /** Steps already holding an anchor. */
  taken?: number[];
  aaDistance?: number;
  tolerance?: number;
}

/** The nearest step a color at `position` can replace while staying at
 * least aaDistance (less the tolerance) from every partner step and
 * keeping contrast in order with its neighbours. The first and last steps
 * are reserved for the background and the far end. */
export function snapStep(
  position: number,
  steps: number[],
  {
    taken = [],
    aaDistance = DEFAULT_RANGE.aaDistance,
    tolerance = DEFAULT_RANGE.tolerance,
  }: SnapOptions = {},
): number | null {
  const sorted = [...steps].sort((a, b) => a - b);
  const valid = sorted.filter((s, i) => {
    if (i === 0 || i === sorted.length - 1) return false;
    if (taken.includes(s)) return false;
    const prev = sorted[i - 1];
    const next = sorted[i + 1];
    if (position <= prev || position >= next) return false;
    const below = sorted.filter((t) => s - t >= aaDistance);
    const above = sorted.filter((t) => t - s >= aaDistance);
    const ok = (gap: number) => gap >= aaDistance - tolerance;
    return (
      below.every((t) => ok(position - t)) &&
      above.every((t) => ok(t - position))
    );
  });
  if (valid.length === 0) return null;
  return valid.reduce((best, s) =>
    Math.abs(s - position) < Math.abs(best - position) ? s : best,
  );
}

/** Binary-search OKHSL lightness so the sRGB luminance equals Y. */
export function solveLightness(h: number, s: number, Y: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2;
    const rgb = clampRgb(toRgb({ mode: 'okhsl', h, s, l: mid }));
    if (wcagLuminance(rgb) < Y) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// Keep consecutive hues within 180° of each other so interpolation takes
// the short way around the wheel.
function unwrapHues(hues: number[]): number[] {
  const out = [hues[0]];
  for (let i = 1; i < hues.length; i++) {
    let h = hues[i];
    while (h - out[i - 1] > 180) h -= 360;
    while (h - out[i - 1] < -180) h += 360;
    out.push(h);
  }
  return out;
}

const mod360 = (h: number) => ((h % 360) + 360) % 360;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
