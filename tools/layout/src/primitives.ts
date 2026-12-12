// The names layout's classes are built from. Steps come from spacing
// and ratios from imagery, so the classes can't drift from the tokens.

import { RATIOS } from '../../imagery/src/imagery.ts';
import {
  FIXED_STEPS,
  FLUID_STEPS,
  stepName,
} from '../../spacing/src/scale.ts';

/** Spacing's layout steps, smallest first: '000' ... '5'. The detail
 * steps are left out: they are for the insides of components. */
export const STEPS: readonly string[] = [...FIXED_STEPS, ...FLUID_STEPS]
  .sort((a, b) => a - b)
  .map(stepName);

/** Imagery's ratios as CSS values, e.g. wide is '16 / 9'. */
export const RATIO_NAMES: readonly { name: string; ratio: string }[] =
  RATIOS.map(([name, n, d]) => ({ name, ratio: `${n} / ${d}` }));

/** What each size setting is when nothing sets it. */
export const DEFAULTS = {
  sidebarWidth: 'auto',
  switcherThreshold: 'var(--measure, 65ch)',
  gridMin: '16rem',
  coverMinHeight: '100svh',
  reelItemWidth: 'auto',
} as const;
