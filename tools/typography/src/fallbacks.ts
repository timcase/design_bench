// Fallback fonts adjusted to match a web font, so text barely moves
// when the web font loads. Capsize/Fontaine method: scale by average
// character width, then override ascent, descent and line gap.

import { entireMetricsCollection } from
  '@capsizecss/metrics/entireMetricsCollection';
import type { Metrics } from './fonts.ts';
import { STACKS } from './stacks.ts';

export interface Adjustment {
  sizeAdjust: number;
  ascent: number;
  descent: number;
  lineGap: number;
}

export interface FallbackFace extends Adjustment {
  name: string;
  local: string[];
}

const pct = (x: number) => Number((x * 100).toFixed(2));

export function adjust(web: Metrics, fallback: Metrics): Adjustment {
  const size =
    web.xWidthAvg / web.unitsPerEm / (fallback.xWidthAvg / fallback.unitsPerEm);
  const em = web.unitsPerEm * size;
  return {
    sizeAdjust: pct(size),
    ascent: pct(web.ascent / em),
    descent: pct(Math.abs(web.descent) / em),
    lineGap: pct(web.lineGap / em),
  };
}

/** Capsize keys its collection by camelCase family name. */
function capsizeKey(family: string): string {
  const words = family.replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/);
  return words
    .filter(Boolean)
    .map((w, i) =>
      i === 0
        ? w.toLowerCase()
        : w[0].toUpperCase() + w.slice(1).toLowerCase(),
    )
    .join('');
}

type Collection = Record<
  string,
  Metrics & { familyName: string; postscriptName: string }
>;
const COLLECTION = entireMetricsCollection as unknown as Collection;

export function fallbacksFor(
  face: string,
  category: string,
  web: Metrics,
): { faces: FallbackFace[]; dropped: string[]; stack: string[] } {
  const stack = STACKS[category];
  if (!stack) throw new Error(`unknown fallback category "${category}"`);
  const faces: FallbackFace[] = [];
  const dropped: string[] = [];
  for (const font of stack.fonts) {
    if (font === face) continue;
    const m = COLLECTION[capsizeKey(font)];
    if (!m) {
      dropped.push(font);
      continue;
    }
    faces.push({
      name: `${face} Fallback ${font}`,
      local: [...new Set([m.familyName, m.postscriptName])],
      ...adjust(web, m),
    });
  }
  return {
    faces,
    dropped,
    stack: [face, ...faces.map((f) => f.name), stack.generic],
  };
}
