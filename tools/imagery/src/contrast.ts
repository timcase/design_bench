// WCAG contrast, and how dark a scrim must be for light text on any
// photo. Mixing is in sRGB, as color-mix(in srgb) and the browser's
// compositing of a translucent layer both are.

const channels = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

const toHex = (rgb: number[]) =>
  '#' +
  rgb
    .map((c) => Math.round(c).toString(16).padStart(2, '0'))
    .join('');

/** WCAG relative luminance. */
export function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** a mixed with b, t being b's share (0 to 1). */
export function mix(a: string, b: string, t: number): string {
  const ca = channels(a);
  const cb = channels(b);
  return toHex(ca.map((c, i) => c + (cb[i] - c) * t));
}

/**
 * The least share of black, to 0.01, that gives white text the ratio
 * over a pure white pixel: the worst a photo can do.
 */
export function scrimAlpha(white: string, black: string, ratio: number) {
  if (contrast(white, black) < ratio) {
    throw new Error(`${white} on ${black} can't reach ${ratio}:1`);
  }
  let lo = 0;
  let hi = 1;
  while (hi - lo > 0.001) {
    const t = (lo + hi) / 2;
    if (contrast(white, mix(white, black, t)) >= ratio) hi = t;
    else lo = t;
  }
  return Math.ceil(hi * 100) / 100;
}

/** The scrim under body text, as a whole percent, up to a multiple of 5. */
export function scrimPercent(white: string, black: string): number {
  return Math.ceil((scrimAlpha(white, black, 4.5) * 100) / 5) * 5;
}
