// The fluid type scale: each step is a size at a 360px screen and at a
// 1240px screen, interpolated with clamp() (the Utopia method).

export const MIN_VW = 360;
export const MAX_VW = 1240;

export interface ScaleEnd {
  base: number;
  ratio: number;
}

/** Step names: -2 is '000', -1 is '00', then '0', '1', '2' ... */
export function stepName(step: number): string {
  return step < 0 ? '0'.repeat(1 - step) : String(step);
}

/** A number with up to 4 decimals and no trailing zeros. */
const fmt = (n: number) => String(Number(n.toFixed(4)));

export function fluidSize(
  mobile: ScaleEnd,
  desktop: ScaleEnd,
  step: number,
): { mobile: number; desktop: number; css: string } {
  const a = mobile.base * mobile.ratio ** step;
  const b = desktop.base * desktop.ratio ** step;
  const slope = (b - a) / (MAX_VW - MIN_VW);
  const intercept = a - slope * MIN_VW;
  const [lo, hi] = a < b ? [a, b] : [b, a];
  const sign = slope < 0 ? '-' : '+';
  const css =
    `clamp(${fmt(lo / 16)}rem, ${fmt(intercept / 16)}rem ` +
    `${sign} ${fmt(Math.abs(slope) * 100)}vw, ${fmt(hi / 16)}rem)`;
  return { mobile: a, desktop: b, css };
}
