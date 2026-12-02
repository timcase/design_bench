// Sizes worked out from a project's choices. Values that grow run from
// a 360px to a 1240px screen (the Utopia method, as in typography and
// spacing).

import type { BodySize } from './project.ts';

export const MIN_VW = 360;
export const MAX_VW = 1240;
/** Smallest control height with a mouse (WCAG 2.5.8) and on touch. */
export const MOUSE_MIN = 24;
export const TOUCH_MIN = 44;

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

export interface Size {
  mobile: number;
  desktop: number;
  css: string;
}

/**
 * The control height: the target at a 360px screen, growing in step
 * with the body text, so it stays fixed when the text does.
 */
export function controlHeight(target: number, body: BodySize): Size {
  const mobile = target;
  const desktop = (target * body.desktop) / body.mobile;
  const fixed = fmt(mobile) === fmt(desktop);
  return {
    mobile,
    desktop,
    css: fixed ? rem(mobile) : fluid(mobile, desktop),
  };
}
