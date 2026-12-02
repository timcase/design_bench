// The spacing scale. Steps 0 to 5 are fluid between a 360px and a
// 1240px screen (the Utopia method, as in the typography tool). Steps
// 000 and 00 are fixed, so small gaps don't shrink on wide screens.

import type { Project, TypeScale } from './project.ts';

export const MIN_VW = 360;
export const MAX_VW = 1240;

/** A spacing ratio stays within this range at both screen sizes. */
export const RATIO_RANGE = { lo: 1.3, hi: 1.6 };
/** Below this desktop type ratio, the spacing ratio is its square. */
export const SQUARE_BELOW = 1.3;

export const FLUID_STEPS = [0, 1, 2, 3, 4, 5];
export const FIXED_STEPS = [-2, -1];
export const DETAIL = [2, 4, 8];

/** Step names: -2 is '000', -1 is '00', then '0', '1', '2' ... */
export function stepName(step: number): string {
  return step < 0 ? '0'.repeat(1 - step) : String(step);
}

/** A number with up to 4 decimals and no trailing zeros. */
export const fmt = (n: number) => String(Number(n.toFixed(4)));
export const rem = (px: number) => `${fmt(px / 16)}rem`;

export function fluid(mobilePx: number, desktopPx: number): string {
  const slope = (desktopPx - mobilePx) / (MAX_VW - MIN_VW);
  const intercept = mobilePx - slope * MIN_VW;
  const [lo, hi] =
    mobilePx < desktopPx ? [mobilePx, desktopPx] : [desktopPx, mobilePx];
  const sign = slope < 0 ? '-' : '+';
  return (
    `clamp(${rem(lo)}, ${rem(intercept)} ${sign} ` +
    `${fmt(Math.abs(slope) * 100)}vw, ${rem(hi)})`
  );
}

export interface RatioEnd {
  value: number;
  /** How the value was chosen, before limits. */
  source: 'squared' | 'type' | 'override';
  /** The value before limits, when the limits changed it. */
  adjustedFrom?: number;
}

export function spacingRatio(
  typeRatio: number,
  square: boolean,
  override: number | undefined,
): RatioEnd {
  const source = override !== undefined
    ? 'override'
    : square ? 'squared' : 'type';
  const start = override ?? (square ? typeRatio ** 2 : typeRatio);
  const limited = Math.min(
    RATIO_RANGE.hi,
    Math.max(RATIO_RANGE.lo, start, typeRatio),
  );
  const changed = Math.abs(limited - start) > 1e-9;
  return changed
    ? { value: limited, source, adjustedFrom: start }
    : { value: limited, source };
}

export interface Step {
  step: number;
  name: string;
  mobile: number;
  desktop: number;
  fixed: boolean;
  /** CSS value at density 1. */
  css: string;
}

export interface Scale {
  type: TypeScale;
  ratio: { mobile: RatioEnd; desktop: RatioEnd };
  steps: Step[];
}

const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

export function buildScale(project: Project, type: TypeScale): Scale {
  const square = type.desktop.ratio < SQUARE_BELOW;
  const ratio = {
    mobile: spacingRatio(type.mobile.ratio, square, project.ratioMobile),
    desktop: spacingRatio(type.desktop.ratio, square, project.ratio),
  };
  const at = (step: number) => ({
    mobile: type.mobile.base * ratio.mobile.value ** step,
    desktop: type.desktop.base * ratio.desktop.value ** step,
  });

  const steps: Step[] = [];
  for (const step of FIXED_STEPS) {
    const { mobile, desktop } = at(step);
    const px = even((mobile + desktop) / 2);
    steps.push({
      step,
      name: stepName(step),
      mobile: px,
      desktop: px,
      fixed: true,
      css: rem(px),
    });
  }
  for (const step of FLUID_STEPS) {
    const { mobile, desktop } = at(step);
    steps.push({
      step,
      name: stepName(step),
      mobile,
      desktop,
      fixed: false,
      css: fluid(mobile, desktop),
    });
  }
  return { type, ratio, steps };
}
