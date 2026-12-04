// Shared test inputs.

import { parse, stringify } from 'yaml';
import type { FontFacts } from '../src/fonts.ts';

export const ECO = `# Eco-Critter Chronicles
palette: playground

faces:
  Bricolage Grotesque:
    fallback: rounded-sans
    static: no
    fake italic: blocked
  Inter:
    fallback: neo-grotesque
monospace: none

scale: 18px 1.5
scale mobile: 16px 1.25
steps: -1 +5

tier: default
families:
  Display: Bricolage Grotesque
  Headline: Bricolage Grotesque
  Body: Inter
  Label: Inter

styles:
  Display L:
    step: +5
    weight: 700
  Display M:
    step: +4
    weight: 700
  Headline L:
    step: +3
    weight: 400
  Headline M:
    step: +2
    weight: 400
  Headline S:
    step: +1
    weight: 400
  Body M:
    step: 0
    weight: 400
  Body S:
    step: -1
    weight: 400
  Label M:
    step: 0
    weight: 500
  Label S:
    step: -1
    weight: 500

minimum size: ok
`;

/** A copy of a project file with its parsed fields changed. */
export function edit(text: string, change: (doc: any) => void): string {
  const doc = parse(text);
  change(doc);
  return stringify(doc);
}

const METRICS = {
  unitsPerEm: 2048,
  ascent: 1984,
  descent: -494,
  lineGap: 0,
  xHeight: 1118,
  xWidthAvg: 978,
};

/** Facts for a family without reading a file. */
export function facts(
  family: string,
  opts: {
    axes?: FontFacts['axes'];
    italic?: boolean;
    statics?: number[];
  },
): FontFacts {
  const url = new URL(`file:///cache/${family}.ttf`);
  return {
    family,
    upright: url,
    italic: opts.italic ? new URL(`file:///cache/${family}-i.ttf`) : null,
    statics: Object.fromEntries((opts.statics ?? []).map((w) => [w, url])),
    axes: opts.axes ?? {},
    features: [],
    metrics: METRICS,
  };
}

export const ECO_FACTS = new Map([
  [
    'Bricolage Grotesque',
    facts('Bricolage Grotesque', {
      axes: { wght: { min: 200, max: 800 }, opsz: { min: 12, max: 96 } },
    }),
  ],
  [
    'Inter',
    facts('Inter', {
      axes: { wght: { min: 100, max: 900 }, opsz: { min: 14, max: 32 } },
      italic: true,
    }),
  ],
]);

export const AUTO = `# Automotive blog
faces:
  Roboto Slab:
    fallback: slab-serif
    static: yes
    fake italic: blocked
  Open Sans:
    fallback: neo-grotesque
    static: yes
monospace: none
scale: 18px 1.333
scale mobile: 16px 1.25
steps: -2 +5
tier: minimum
families:
  Headline: Roboto Slab
  Body: Open Sans
  Label: Open Sans
styles:
  Headline L:
    step: +5
    weight: 800
  Headline M:
    step: +2
    weight: 700
  Body M:
    step: 0
    weight: 400
  Body S:
    step: -1
    weight: 400
  Label M:
    step: -1
    weight: 400
minimum size: ok
`;

export const AUTO_FACTS = new Map([
  [
    'Roboto Slab',
    facts('Roboto Slab', { axes: { wght: { min: 100, max: 900 } } }),
  ],
  [
    'Open Sans',
    facts('Open Sans', {
      axes: { wght: { min: 300, max: 800 }, wdth: { min: 75, max: 100 } },
      italic: true,
    }),
  ],
]);
