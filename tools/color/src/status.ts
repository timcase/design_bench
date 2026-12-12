// Status colors (error, success, warning, info, accent) adapted to a
// palette: each keeps a hue range that reads correctly, picks the hue in
// that range farthest from the palette's own colors, and takes on the
// palette's overall saturation.

import { converter } from 'culori';

const toOkhsl = converter('okhsl');

export interface StatusSpec {
  name: string;
  /** OKHSL hue range that still reads as this color. */
  range: [number, number];
  /** Preferred hue when the palette does not crowd it. */
  h: number;
  /** Saturation for a fully saturated palette. */
  s: number;
  /** Saturation never goes below this, however muted the palette, so
   * alarm roles stay recognizable. 0 lets the role follow the palette. */
  minS: number;
  /** Light-mode step where the scale is most saturated. Amber peaks
   * lighter because yellows are only vivid when light. */
  step: number;
}

export const STATUS: StatusSpec[] = [
  { name: 'red', range: [15, 35], h: 27, s: 0.85, minS: 0.75, step: 55 },
  { name: 'green', range: [135, 160], h: 149, s: 0.85, minS: 0.6, step: 55 },
  { name: 'amber', range: [55, 80], h: 65, s: 0.95, minS: 0.85, step: 35 },
  { name: 'blue', range: [245, 270], h: 260, s: 0.85, minS: 0, step: 55 },
  { name: 'purple', range: [290, 320], h: 302, s: 0.8, minS: 0, step: 55 },
];

/** Palette colors less saturated than this have no hue worth avoiding. */
export const MIN_HUE_SATURATION = 0.25;

/** A status hue this far (degrees) from every palette hue is distinct
 * enough; there is no need to move further from the preferred hue. */
export const CLEAR_DISTANCE = 30;

/** Closer than this, a status color and a palette color read as the
 * same color. */
export const COLLISION_DISTANCE = 15;

export interface StatusChoice {
  name: string;
  h: number;
  s: number;
  step: number;
  /** The palette color nearest in hue, if any is saturated enough. */
  nearest: { hex: string; distance: number } | null;
  collides: boolean;
}

export interface StatusOptions {
  /** Apply each role's minimum saturation (default true). */
  minimums?: boolean;
}

export function chooseStatus(
  paletteHexes: string[],
  { minimums = true }: StatusOptions = {},
): StatusChoice[] {
  const colors = paletteHexes.map((hex) => {
    const c = toOkhsl(hex);
    return { hex, h: c?.h ?? 0, s: c?.s ?? 0 };
  });
  const hued = colors.filter((c) => c.s >= MIN_HUE_SATURATION);
  const factor = saturationFactor(colors.map((c) => c.s));

  return STATUS.map((spec) => {
    const h = pickHue(spec, hued.map((c) => c.h));
    const nearest = hued
      .map((c) => ({ hex: c.hex, distance: hueDistance(h, c.h) }))
      .sort((a, b) => a.distance - b.distance)[0];
    return {
      name: spec.name,
      h,
      s: Math.max(minimums ? spec.minS : 0, spec.s * factor),
      step: spec.step,
      nearest: nearest ?? null,
      collides: nearest ? nearest.distance < COLLISION_DISTANCE : false,
    };
  });
}

/** Scales status saturation to the palette: muted palettes get muted
 * status colors, but never so muted that red stops reading as red. */
export function saturationFactor(saturations: number[]): number {
  if (saturations.length === 0) return 1;
  const mean = saturations.reduce((a, b) => a + b, 0) / saturations.length;
  return Math.min(1, Math.max(0.65, 0.45 + 0.6 * mean));
}

function pickHue(spec: StatusSpec, avoid: number[]): number {
  const clearance = (h: number) =>
    avoid.length === 0
      ? Infinity
      : Math.min(...avoid.map((a) => hueDistance(h, a)));
  if (clearance(spec.h) >= CLEAR_DISTANCE) return spec.h;

  const [lo, hi] = spec.range;
  const candidates: number[] = [];
  for (let h = lo; h <= hi; h++) candidates.push(h);
  const fromPreferred = (h: number) => Math.abs(h - spec.h);

  const clear = candidates.filter((h) => clearance(h) >= CLEAR_DISTANCE);
  if (clear.length > 0) {
    return clear.reduce((a, b) =>
      fromPreferred(b) < fromPreferred(a) ? b : a,
    );
  }
  return candidates.reduce((a, b) => {
    const diff = clearance(b) - clearance(a);
    if (diff !== 0) return diff > 0 ? b : a;
    return fromPreferred(b) < fromPreferred(a) ? b : a;
  });
}

export function hueDistance(a: number, b: number): number {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return Math.min(d, 360 - d);
}
