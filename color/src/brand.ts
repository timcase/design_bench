// The client's brand colors and every family the design system needs.

import { readFileSync, readdirSync } from 'node:fs';
import { converter } from 'culori';
import { parse } from 'yaml';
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
const PALETTE_DIR = new URL('palette/', ROOT);
const PALETTE_EXT = '.yaml';

export interface BrandColor {
  name: string;
  hex: string;
  /** How the name was chosen when the palette file gave none. */
  match?: NameMatch;
}

/** Every `palette/<name>.yaml` file, by name. */
export function paletteFiles(): { name: string; url: URL }[] {
  return readdirSync(PALETTE_DIR, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(PALETTE_EXT))
    .map((e) => e.name)
    .sort()
    .map((f) => ({
      name: f.slice(0, -PALETTE_EXT.length),
      url: new URL(f, PALETTE_DIR),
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

/** Reads a YAML palette file:
 *
 *     colors:
 *       - navy: "#142C48"   # named
 *       - "#355B7C"         # named automatically from NAMES
 *     white: "#FAFAF7"      # the two ends every scale runs between;
 *     black: "#121212"      # #ffffff and #000000 by default
 *     roles:
 *       primary: navy       # a semantic job; "navy fixed" keeps the
 *                           # fill in dark mode
 *     categories: [navy]    # category colors, set by hand
 */
export function readPalette(path: URL): Palette {
  return parsePalette(readFileSync(path, 'utf8'));
}

const KEYS = ['colors', 'white', 'black', 'roles', 'categories'];

export function parsePalette(text: string): Palette {
  const doc: unknown = parse(text) ?? {};
  if (!isRecord(doc)) throw new Error('a palette must be a YAML mapping');
  for (const key of Object.keys(doc)) {
    if (!KEYS.includes(key)) throw new Error(`unknown palette key "${key}"`);
  }
  if (!Array.isArray(doc.colors) || doc.colors.length === 0) {
    throw new Error('a palette needs a "colors" list');
  }
  const brand = doc.colors.map(readColor);

  const given = brand.flatMap((c) => (c.name ? [c.name] : []));
  for (const name of given) {
    if (SCALE_NAMES.includes(name)) {
      throw new Error(`"${name}" is already the name of a generated scale`);
    }
    if (RESERVED.includes(name)) {
      throw new Error(`"${name}" is a palette key, not a color name`);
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
  const scale = scaleLookup(colors);
  return {
    colors,
    range: makeRange(
      doc.white === undefined ? undefined : readHex(doc.white, 'white'),
      doc.black === undefined ? undefined : readHex(doc.black, 'black'),
    ),
    roles: readRoles(doc.roles, scale),
    categories: readCategories(doc.categories, scale),
  };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function readHex(v: unknown, what: string): string {
  if (typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v)) {
    throw new Error(
      `${what} must be a quoted hex color like "#142C48", not ${String(v)}`,
    );
  }
  return v.toLowerCase();
}

/** A color entry: `"#355B7C"` or `navy: "#142C48"`. */
function readColor(entry: unknown): { name?: string; hex: string } {
  if (typeof entry === 'string') return { hex: readHex(entry, 'a color') };
  if (isRecord(entry) && Object.keys(entry).length === 1) {
    const [[name, hex]] = Object.entries(entry);
    if (!/^[a-z][\w-]*$/i.test(name)) {
      throw new Error(`cannot use "${name}" as a color name`);
    }
    return { name: name.toLowerCase(), hex: readHex(hex, name) };
  }
  throw new Error(`cannot read color entry ${JSON.stringify(entry)}`);
}

/** Finds the scale a role or category means: a scale's name, or a brand
 * color's hex ("#142C48"), which stands for that color's scale whatever
 * it is named. `what` describes the reference for errors. */
type ScaleLookup = (ref: string, what: string) => string;

function scaleLookup(colors: BrandColor[]): ScaleLookup {
  const scales = [...colors.map((c) => c.name), ...SCALE_NAMES];
  return (ref, what) => {
    if (ref.startsWith('#')) {
      const color = colors.find((c) => c.hex === ref);
      if (!color) throw new Error(`${what} uses "${ref}", not a brand color`);
      return color.name;
    }
    if (!scales.includes(ref)) {
      throw new Error(`${what} uses unknown scale "${ref}"`);
    }
    return ref;
  };
}

function readRoles(v: unknown, lookup: ScaleLookup): Role[] {
  if (v === undefined || v === null) return [];
  if (!isRecord(v)) throw new Error('"roles" must be a mapping');
  return Object.entries(v).map(([role, value]) => {
    const [ref, flag, ...rest] = String(value ?? '')
      .trim()
      .toLowerCase()
      .split(/\s+/);
    if (!ref || rest.length > 0 || (flag && flag !== 'fixed')) {
      throw new Error(`cannot read role "${role}: ${String(value)}"`);
    }
    const scale = lookup(ref, `role "${role}"`);
    return { name: role.toLowerCase(), scale, fixed: flag === 'fixed' };
  });
}

function readCategories(v: unknown, lookup: ScaleLookup): string[] | undefined {
  if (v === undefined || v === null) return undefined;
  if (!Array.isArray(v)) throw new Error('"categories" must be a list');
  return v.map((c) => {
    const scale = lookup(String(c).toLowerCase(), 'categories');
    if (STATUS_SCALES.includes(scale)) {
      throw new Error(`"${scale}" is a status color; categories cannot use it`);
    }
    return scale;
  });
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
