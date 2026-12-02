// Plain, design-friendly names for brand colors, so tokens read like
// --color-navy-60 instead of --color-brand-1-60.

import { differenceEuclidean } from 'culori';

/** Each name with the color it stands for. A brand color takes the name
 * whose color is perceptually closest (Oklab). Add names here when the
 * build reports a weak match. */
export const NAMES: [name: string, hex: string][] = [
  // reds and pinks
  ['crimson', '#b0123b'],
  ['ruby', '#8e1a2f'],
  ['wine', '#5e1f2c'],
  ['brick', '#a5402d'],
  ['coral', '#f8785a'],
  ['salmon', '#f4917c'],
  ['rose', '#e8577a'],
  ['pink', '#f49ac1'],
  ['blush', '#f4c8cc'],
  // oranges and browns
  ['orange', '#f28c28'],
  ['tangerine', '#ff7a1a'],
  ['peach', '#ffc49c'],
  ['rust', '#b4501e'],
  ['copper', '#b8692d'],
  ['terracotta', '#c4623f'],
  ['brown', '#6f4a33'],
  ['cocoa', '#4a2c20'],
  ['tan', '#d2b48c'],
  ['sand', '#e3cfa9'],
  ['cream', '#f8f1df'],
  // yellows and olives
  ['gold', '#e3a923'],
  ['yellow', '#f8d33a'],
  ['lemon', '#fbe75b'],
  ['butter', '#fbe8a6'],
  ['ochre', '#c78c1c'],
  ['khaki', '#b6a86a'],
  ['olive', '#6f7a2b'],
  // greens
  ['lime', '#a9d63b'],
  ['leaf', '#5a9e3a'],
  ['emerald', '#1f9d63'],
  ['jade', '#2fa37f'],
  ['forest', '#2b5d34'],
  ['pine', '#1e4d3b'],
  ['moss', '#6b7f3a'],
  ['fern', '#3d7f3f'],
  ['sage', '#9cae8f'],
  ['mint', '#a8e6cf'],
  // teals and cyans
  ['teal', '#1c8c8c'],
  ['turquoise', '#34c3b7'],
  ['aqua', '#6fdde3'],
  ['cyan', '#18b5d6'],
  ['lagoon', '#2a7f8f'],
  // blues
  ['ice', '#dceef7'],
  ['powder', '#b9d4e8'],
  ['sky', '#6db8f2'],
  ['cornflower', '#6c8ee8'],
  ['azure', '#2f8cf0'],
  ['cobalt', '#1f4fb5'],
  ['royal', '#2c49c9'],
  ['sapphire', '#1d3f8f'],
  ['denim', '#3a5f8c'],
  ['navy', '#1b2d50'],
  ['midnight', '#121a33'],
  // purples
  ['indigo', '#3f3aa8'],
  ['violet', '#7a4fd6'],
  ['lavender', '#b9a7e8'],
  ['lilac', '#c8a2d8'],
  ['grape', '#5b2a86'],
  ['plum', '#7a3b6e'],
  ['orchid', '#c06bc9'],
  ['magenta', '#c2257e'],
  ['fuchsia', '#e0399b'],
  ['mauve', '#a87d9b'],
  // neutrals
  ['snow', '#f7f9fa'],
  ['ivory', '#f7f3e8'],
  ['mist', '#e8eef1'],
  ['fog', '#9fb2c0'],
  ['silver', '#c0c4c8'],
  ['ash', '#b4b8bb'],
  ['steel', '#5f7b93'],
  ['slate', '#64748b'],
  ['stone', '#8a857c'],
  ['gray', '#808080'],
  ['graphite', '#4a4d52'],
  ['charcoal', '#36393d'],
  ['ink', '#1c2026'],
];

/** A match further than this (Oklab ΔE) is a poor description of the
 * color; the build warns so the list can grow or the color be named by
 * hand. */
export const WEAK_MATCH = 0.05;

export interface NameMatch {
  name: string;
  /** How far the brand color is from the name's color (Oklab ΔE). */
  distance: number;
  weak: boolean;
}

const deltaE = differenceEuclidean('oklab');

/** Names for colors, in order. Each takes its closest name not already
 * taken, so names are unique; `taken` lists names to avoid from the
 * start (scale names and names written in the palette file). */
export function nameColors(
  hexes: string[],
  taken: Iterable<string> = [],
): NameMatch[] {
  const used = new Set(taken);
  return hexes.map((hex) => {
    const pick = NAMES.map(([name, ref]) => ({
      name,
      distance: deltaE(hex, ref),
    }))
      .filter((c) => !used.has(c.name))
      .sort((a, b) => a.distance - b.distance)[0];
    if (!pick) throw new Error(`no unused name left for ${hex}`);
    used.add(pick.name);
    return { ...pick, weak: pick.distance > WEAK_MATCH };
  });
}
