// Shared test inputs.

import type { FontFacts } from '../src/fonts.ts';

export const ECO = `# Eco-Critter Chronicles
palette: playground

face: Bricolage Grotesque
face: Inter
monospace: none
fallback Bricolage Grotesque: rounded-sans
fallback Inter: neo-grotesque

scale: 18px 1.5
scale mobile: 16px 1.25
steps: -1 +5

tier: default
family Display: Bricolage Grotesque
family Headline: Bricolage Grotesque
family Body: Inter
family Label: Inter

style Display L: +5 700
style Display M: +4 700
style Headline L: +3 400
style Headline M: +2 400
style Headline S: +1 400
style Body M: 0 400
style Body S: -1 400
style Label M: 0 500
style Label S: -1 500

minimum size: ok

# Font-triggered checks
static Bricolage Grotesque: no
fake italic Bricolage Grotesque: blocked
`;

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
face: Roboto Slab
face: Open Sans
monospace: none
fallback Roboto Slab: slab-serif
fallback Open Sans: neo-grotesque
scale: 18px 1.333
scale mobile: 16px 1.25
steps: -2 +5
tier: minimum
family Headline: Roboto Slab
family Body: Open Sans
family Label: Open Sans
style Headline L: +5 800
style Headline M: +2 700
style Body M: 0 400
style Body S: -1 400
style Label M: -1 400
minimum size: ok
static Roboto Slab: yes
static Open Sans: yes
fake italic Roboto Slab: blocked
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
