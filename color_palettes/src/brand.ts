// The client's brand colors and every family the design system needs.

import { readFileSync, readdirSync } from 'node:fs';
import { converter } from 'culori';
import {
  colorAtStep,
  makeRange,
  type FamilySpec,
  type Range,
} from './scale.ts';
import { nameColors, type NameMatch } from './names.ts';
import { STATUS, chooseStatus, type StatusOptions } from './status.ts';
import type { Role } from './semantic.ts';

const toOkhsl = converter('okhsl');

const ROOT = new URL('../', import.meta.url);
const PALETTE_SUFFIX = '_palette';

export interface BrandColor {
  name: string;
  hex: string;
  /** How the name was chosen when the palette file gave none. */
  match?: NameMatch;
}

/** Every `<name>_palette` file in the project root, by name. */
export function paletteFiles(): { name: string; url: URL }[] {
  return readdirSync(ROOT)
    .filter((f) => f.endsWith(PALETTE_SUFFIX))
    .sort()
    .map((f) => ({
      name: f.slice(0, -PALETTE_SUFFIX.length),
      url: new URL(f, ROOT),
    }));
}

export interface Palette {
  colors: BrandColor[];
  /** The palette's white and black, pure unless the file says otherwise. */
  range: Range;
  /** Jobs given to scales (`primary: navy`), in file order. */
  roles: Role[];
  /** Category scales from a `categories:` line; without one, every
   * brand color in file order. */
  categories?: string[];
}

/** Names that set the palette's white and black instead of adding a
 * brand color. */
const RESERVED = ['white', 'black'];

/** Status scales; categories cannot use them. */
const STATUS_SCALES = ['red', 'amber', 'green', 'blue'];

/** Names of the scales the tool generates; brand colors cannot use them. */
const SCALE_NAMES = [...STATUS.map((s) => s.name), 'neutral'];

/** Reads a palette file. A word after a hex names the color
 * ("#142C48 navy"); unnamed colors get the closest unused name from
 * NAMES. The names `white` and `black` set the two ends every scale runs
 * between ("#FAFAF7 white"); they default to #ffffff and #000000.
 * A line `<role>: <scale>` gives a scale a semantic job
 * ("primary: navy"); add `fixed` to keep its fill in dark mode.
 * `categories: navy fog` sets the category colors by hand. */
export function readPalette(path: URL): Palette {
  return parsePalette(readFileSync(path, 'utf8'));
}

export function parsePalette(text: string): Palette {
  const found = [
    ...text.matchAll(/(#[0-9a-f]{6})\b[ \t]*([a-z][\w-]*)?/gi),
  ].map((m) => ({ name: m[2]?.toLowerCase(), hex: m[1].toLowerCase() }));
  const end = (name: string) => found.find((c) => c.name === name)?.hex;
  const brand = found.filter((c) => !RESERVED.includes(c.name ?? ''));

  const given = brand.flatMap((c) => (c.name ? [c.name] : []));
  for (const name of given) {
    if (SCALE_NAMES.includes(name)) {
      throw new Error(`"${name}" is already the name of a generated scale`);
    }
    if (given.indexOf(name) !== given.lastIndexOf(name)) {
      throw new Error(`"${name}" names more than one palette color`);
    }
  }
  const unnamed = brand.filter((c) => !c.name);
  const matches = nameColors(
    unnamed.map((c) => c.hex),
    [...SCALE_NAMES, ...RESERVED, ...given],
  );
  const colors = brand.map((c) =>
    c.name
      ? { name: c.name, hex: c.hex }
      : {
          name: matches[unnamed.indexOf(c)].name,
          hex: c.hex,
          match: matches[unnamed.indexOf(c)],
        },
  );
  return {
    colors,
    range: makeRange(end('white'), end('black')),
    ...parseRoles(text, [...colors.map((c) => c.name), ...SCALE_NAMES]),
  };
}

function parseRoles(
  text: string,
  scales: string[],
): { roles: Role[]; categories?: string[] } {
  const lines = [...text.matchAll(/^[ \t]*([a-z][\w-]*):(.*)$/gim)];
  const list = lines.find((m) => m[1].toLowerCase() === 'categories');
  let categories: string[] | undefined;
  if (list) {
    categories = list[2].trim().toLowerCase().split(/\s+/).filter(Boolean);
    for (const c of categories) {
      if (STATUS_SCALES.includes(c)) {
        throw new Error(`"${c}" is a status color; categories cannot use it`);
      }
      if (!scales.includes(c)) {
        throw new Error(`categories use unknown scale "${c}"`);
      }
    }
  }
  const roles = lines.filter((m) => m !== list).map((m) => {
    const [scale, flag, ...rest] = m[2].trim().toLowerCase().split(/\s+/);
    if (!scale || rest.length > 0 || (flag && flag !== 'fixed')) {
      throw new Error(`cannot read role line "${m[0].trim()}"`);
    }
    if (!scales.includes(scale)) {
      throw new Error(`role "${m[1]}" uses unknown scale "${scale}"`);
    }
    return { name: m[1].toLowerCase(), scale, fixed: flag === 'fixed' };
  });
  return { roles, categories };
}

/** Token steps, every 5. How many steps apart reach 4.5:1 depends on the
 * palette's white and black (Range.aaDistance). */
export const STEPS = Array.from({ length: 21 }, (_, i) => i * 5);

/** Neutral: the first brand color's hue at low saturation. */
const NEUTRAL = { s: 0.1, step: 50 };

export function brandFamilies(palette: Palette): FamilySpec[] {
  return palette.colors.map((c) => ({ name: c.name, anchors: [c.hex] }));
}

export function statusFamilies(
  palette: Palette,
  options: StatusOptions = {},
): FamilySpec[] {
  return chooseStatus(
    palette.colors.map((c) => c.hex),
    options,
  ).map((c) => ({
    name: c.name,
    anchors: [colorAtStep(c.h, c.s, c.step, palette.range)],
  }));
}

export function neutralFamily(palette: Palette): FamilySpec {
  const h = toOkhsl(palette.colors[0].hex)?.h ?? 0;
  return {
    name: 'neutral',
    anchors: [colorAtStep(h, NEUTRAL.s, NEUTRAL.step, palette.range)],
  };
}

/** Category colors for charts, tags and avatars: the palette's
 * `categories:` line, or its brand colors in file order. */
export function paletteCategories(palette: Palette): string[] {
  return palette.categories ?? palette.colors.map((c) => c.name);
}

export function allFamilies(
  palette: Palette,
  options: StatusOptions = {},
): {
  group: string;
  specs: FamilySpec[];
}[] {
  return [
    { group: 'brand', specs: brandFamilies(palette) },
    { group: 'status', specs: statusFamilies(palette, options) },
    { group: 'neutral', specs: [neutralFamily(palette)] },
  ];
}
