// Finds scales that are close enough to be near-duplicates.

import { differenceEuclidean } from 'culori';
import type { Swatch } from './scale.ts';

const deltaE = differenceEuclidean('oklab');

/** Below this largest per-step difference (Oklab ΔE), two scales look
 * like variants of one another. About 0.02 is barely noticeable. */
export const DUPLICATE_THRESHOLD = 0.035;

export interface Similarity {
  a: string;
  b: string;
  /** Largest difference between same-numbered steps. */
  maxDelta: number;
  duplicate: boolean;
}

export function compareScales(
  scales: { name: string; swatches: Swatch[] }[],
): Similarity[] {
  const out: Similarity[] = [];
  for (let i = 0; i < scales.length; i++) {
    for (let j = i + 1; j < scales.length; j++) {
      const a = scales[i];
      const b = scales[j];
      const maxDelta = Math.max(
        ...a.swatches.map((s, k) => deltaE(s.hex, b.swatches[k].hex)),
      );
      out.push({
        a: a.name,
        b: b.name,
        maxDelta,
        duplicate: maxDelta < DUPLICATE_THRESHOLD,
      });
    }
  }
  return out.sort((x, y) => x.maxDelta - y.maxDelta);
}
