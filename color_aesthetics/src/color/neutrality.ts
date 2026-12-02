// Two separate notions of neutrality (review decision 2):
//
//   Perceptual neutrality is intrinsic to a color, judged from its own
//   chroma only:
//     neutral   OKLCH C < 0.025: reads as gray
//     tinted    C < 0.045 and relative chroma < 0.30: a gray with a
//               visible cast (warm gray, blue-gray, sand, charcoal);
//               pastels and navy (C ≈ 0.06–0.08) are chromatic
//     chromatic everything else
//
//   Functional neutrality is a property of a role in a composition:
//   does this role act as part of the neutral field? Field roles
//   (canvas, surface, foreground) are functionally neutral when their
//   color is neutral or tinted. The foreground (text) is also neutral
//   when muted relative to the palette's most colorful color (navy ink
//   beside neon). A clearly chromatic canvas or surface counts as color
//   even when pale: a pink page is a colored page (version 3). Color roles
//   (primary, secondary, accent) are functionally neutral only when
//   their color is perceptually neutral, or a tinted color that is
//   muted relative to the palette.

import type { PaletteRole } from '../model/types';
import { relativeChroma, type Oklch } from './space';

export type PerceptualClass = 'neutral' | 'tinted' | 'chromatic';

export const NEUTRAL_C = 0.025;
export const TINTED_C = 0.045;
export const TINTED_RELATIVE = 0.3;
/** "Muted in context": below this share of the palette's max chroma. */
export const CONTEXT_SHARE = 0.4;

export function perceptualClass(c: Oklch): PerceptualClass {
  if (c.c < NEUTRAL_C) return 'neutral';
  if (c.c < TINTED_C && relativeChroma(c) < TINTED_RELATIVE) return 'tinted';
  return 'chromatic';
}

export const fieldRoles: PaletteRole[] = ['canvas', 'surface', 'foreground'];
export const colorRoles: PaletteRole[] = ['primary', 'secondary', 'accent'];

export function isFunctionallyNeutral(
  role: PaletteRole,
  c: Oklch,
  paletteMaxChroma: number,
): boolean {
  const cls = perceptualClass(c);
  if (cls === 'neutral') return true;
  const mutedInContext = c.c < CONTEXT_SHARE * paletteMaxChroma;
  const isField = fieldRoles.includes(role);
  if (cls === 'tinted') return isField || mutedInContext;
  return role === 'foreground' && mutedInContext && relativeChroma(c) < 0.35;
}
