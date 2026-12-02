// Derived, data-driven observations about a profile, used to explain
// what makes an aesthetic recognizable relative to the rest of the
// catalog.

import { profiles } from './profile';
import { infoFor, labelFor, type ScaleKey } from './scales';
import type { AestheticProfile } from './types';

export interface DistinctiveTrait {
  key: ScaleKey;
  value: string;
  label: string;
  /** How many of the 28 profiles accept this value, including this one. */
  sharedBy: number;
}

const traitKeys: ScaleKey[] = [
  'temperature',
  'chroma',
  'lightness',
  'contrast',
  'hueDiversity',
  'hueHarmony',
  'neutralDominance',
  'accentStrategy',
];

/**
 * Preferred values that few other profiles accept. A value accepted by
 * at most `threshold` profiles is considered distinctive.
 */
export function distinctiveTraits(
  profile: AestheticProfile,
  threshold = 7,
): DistinctiveTrait[] {
  const out: DistinctiveTrait[] = [];
  for (const key of traitKeys) {
    const value = profile[key].preferred;
    const sharedBy = profiles.filter((p) =>
      (p[key].accepted as string[]).includes(value),
    ).length;
    if (sharedBy <= threshold) {
      out.push({
        key,
        value,
        label: `${labelFor(key, value)} ${infoFor(key).name.toLowerCase()}`,
        sharedBy,
      });
    }
  }
  return out.sort((a, b) => a.sharedBy - b.sharedBy);
}
