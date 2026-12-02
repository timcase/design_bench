// Color tokens for the website specimen.
//
// The six palette roles are used exactly as generated. A realistic page
// also needs a few values the palette does not define: text on the
// filled roles, quieter supporting text, borders, hover states and link
// text. Each is derived by a fixed rule below, preferring palette colors.
// Pure black or white is used only as a recorded fallback, and only for
// text on a filled role where no palette color reaches 4.5:1. No derived
// value changes how a palette color looks; derivations exist only so
// text stays readable and interface details have a consistent color.

import { formatHex, interpolate } from 'culori';
import { contrastRatio, hexToOklch } from '../color/space';
import type { PaletteRole } from '../model/types';

export const TEXT_MIN = 4.5;
const BLACK = '#000000';
const WHITE = '#FFFFFF';

export type DerivedToken =
  | 'onPrimary'
  | 'onSecondary'
  | 'onAccent'
  | 'mutedText'
  | 'border'
  | 'primaryHover'
  | 'secondaryHover'
  | 'link';

export type TokenName = PaletteRole | DerivedToken;

export interface Derivation {
  token: DerivedToken;
  value: string;
  rule: string;
  /** True when the rule had to fall back to a non-palette value. */
  fallback: boolean;
}

export interface SpecimenTokens {
  colors: Record<TokenName, string>;
  derivations: Derivation[];
}

/** Mixes two colors in OKLab; t = 0 gives a, t = 1 gives b. */
export function mix(a: string, b: string, t: number): string {
  return formatHex(interpolate([a, b], 'oklab')(t)).toUpperCase();
}

/** The candidate with the highest contrast against `bg`. */
function best(bg: string, candidates: string[]): string {
  return candidates.reduce((x, y) =>
    contrastRatio(y, bg) > contrastRatio(x, bg) ? y : x,
  );
}

export function specimenTokens(
  roles: Record<PaletteRole, string>,
): SpecimenTokens {
  const derivations: Derivation[] = [];
  const palettePool = [roles.foreground, roles.canvas, roles.surface];

  // Text on a filled role: the palette's foreground, canvas or surface,
  // whichever contrasts most; black or white only if none reaches 4.5:1.
  const onColor = (token: DerivedToken, bg: string, name: string) => {
    const fromPalette = best(bg, palettePool);
    const ok = contrastRatio(fromPalette, bg) >= TEXT_MIN;
    const value = ok ? fromPalette : best(bg, [BLACK, WHITE]);
    derivations.push({
      token,
      value,
      rule:
        `Text on ${name}: the palette foreground, canvas or surface with ` +
        `the most contrast; black or white if none reaches ${TEXT_MIN}:1.`,
      fallback: !ok,
    });
    return value;
  };
  const onPrimary = onColor('onPrimary', roles.primary, 'primary');
  const onSecondary = onColor('onSecondary', roles.secondary, 'secondary');
  const onAccent = onColor('onAccent', roles.accent, 'accent');

  // Supporting copy: the foreground mixed 30% toward the canvas, backed
  // off in steps until it reads at 4.5:1 on canvas and surface.
  let mutedText = roles.foreground;
  for (const t of [0.3, 0.2, 0.1]) {
    const m = mix(roles.foreground, roles.canvas, t);
    if (
      contrastRatio(m, roles.canvas) >= TEXT_MIN &&
      contrastRatio(m, roles.surface) >= TEXT_MIN
    ) {
      mutedText = m;
      break;
    }
  }
  derivations.push({
    token: 'mutedText',
    value: mutedText,
    rule:
      'Supporting text: foreground mixed 30% (then 20%, 10%, 0%) toward ' +
      'the canvas in OKLab, the first step that keeps 4.5:1 on canvas ' +
      'and surface.',
    fallback: false,
  });

  const border = mix(roles.canvas, roles.foreground, 0.15);
  derivations.push({
    token: 'border',
    value: border,
    rule: 'Borders and dividers: canvas mixed 15% toward foreground (OKLab).',
    fallback: false,
  });

  // Hover: move the fill 12% away from its text color, so hover never
  // lowers the label's contrast.
  const hover = (token: DerivedToken, fill: string, on: string) => {
    const away = hexToOklch(on).l > 0.5 ? BLACK : WHITE;
    const value = mix(fill, away, 0.12);
    derivations.push({
      token,
      value,
      rule:
        'Hover fill: the fill mixed 12% toward black or white, whichever ' +
        'moves it away from its text color.',
      fallback: false,
    });
    return value;
  };
  const primaryHover = hover('primaryHover', roles.primary, onPrimary);
  const secondaryHover = hover('secondaryHover', roles.secondary, onSecondary);

  // Inline links: in the primary color when it reads as text on both
  // canvas and surface; otherwise in the foreground color, with the
  // primary color kept as the underline (decoration, not text).
  const primaryReads =
    contrastRatio(roles.primary, roles.canvas) >= TEXT_MIN &&
    contrastRatio(roles.primary, roles.surface) >= TEXT_MIN;
  const link = primaryReads ? roles.primary : roles.foreground;
  derivations.push({
    token: 'link',
    value: link,
    rule:
      'Link text: primary if it reaches 4.5:1 on canvas and surface; ' +
      'otherwise foreground, with a primary-colored underline.',
    fallback: false,
  });

  return {
    colors: {
      ...roles,
      onPrimary,
      onSecondary,
      onAccent,
      mutedText,
      border,
      primaryHover,
      secondaryHover,
      link,
    },
    derivations,
  };
}
