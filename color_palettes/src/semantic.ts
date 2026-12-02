// Semantic tokens: jobs (text, surfaces, borders, buttons) mapped onto
// the static primitives in tokens.css, for light and dark mode.
//
// Every role is a distance from the page background, so its contrast
// follows from the step numbers and holds for any palette. Dark mode
// uses step 100 - n, which has the same contrast against black as step
// n has against white, except that the page and everything placed
// relative to it sit DARK_LIFT steps further from black. The dark page
// is then a near-black gray, leaving the palette's black below it for
// shadows.

import { STEPS, type Palette } from './brand.ts';
import { MAX_STEP, STEP_SIZE, type Mode } from './scale.ts';

/** A primitive without its `--color-` prefix: `navy-85`, `white`. */
export type Ref = string;

export interface Token {
  name: string;
  group: string;
  light: Ref;
  dark: Ref;
}

/** A job given to a scale: a status meaning, or a brand role from the
 * palette file (`primary: navy`). */
export interface Role {
  name: string;
  scale: string;
  /** Keep the solid fill and its label the same in dark mode. */
  fixed?: boolean;
}

/** Status meanings and the scales that carry them. */
export const STATUS_ROLES: Role[] = [
  { name: 'error', scale: 'red' },
  { name: 'warning', scale: 'amber' },
  { name: 'success', scale: 'green' },
  { name: 'info', scale: 'blue' },
];

/** Steps the surfaces use. Text and strong borders are spaced from the
 * highest of them, so they hold on every surface. */
const SURFACES = { 'surface-1': 5, 'surface-2': 10 };
const TOP_SURFACE = Math.max(...Object.values(SURFACES));
const BORDER = 20;
const TEXT = 90;
/** Disabled text: visible but deliberately below AA, which WCAG does not
 * require for disabled controls. */
const DISABLED = 35;

/** How far the dark-mode page sits above the palette's black, in steps.
 * Surfaces, borders and text move with it, so every promise holds. */
export const DARK_LIFT = STEP_SIZE;

/** WCAG 1.4.11 contrast for borders of controls such as inputs. */
export const UI_RATIO = 3;

/** Names the neutral tokens take; roles may not reuse them. */
export const NEUTRAL_NAMES = [
  'background',
  ...Object.keys(SURFACES),
  'border',
  'border-strong',
  'text',
  'text-muted',
  'text-disabled',
  'link',
  'link-hover',
  'focus',
];

/** Where a role's solid fill sits and which end labels it. */
export interface Solid {
  step: number;
  label: 'white' | 'black';
}

/** The base color if a white or black label passes on it, else the
 * nearest step where one does. Ties go to the darker step. */
export function solidStep(base: number, aaDistance: number): Solid {
  const byDistance = [...STEPS].sort(
    (a, b) => Math.abs(a - base) - Math.abs(b - base) || b - a,
  );
  for (const step of byDistance) {
    if (step >= aaDistance) return { step, label: 'white' };
    if (step <= MAX_STEP - aaDistance) return { step, label: 'black' };
  }
  throw new Error('no step passes with white or black text');
}

/** Steps apart that reach a contrast ratio, rounded up to a token step
 * with the same margin tokens.css keeps for 4.5:1. */
export function distanceFor(ratio: number, k: number): number {
  const exact = (MAX_STEP * Math.log(ratio)) / k;
  return Math.ceil((exact + 0.5) / STEP_SIZE) * STEP_SIZE;
}

const flip = (step: number) => MAX_STEP - step;
const other = (end: 'white' | 'black') => (end === 'white' ? 'black' : 'white');

/** A token placed relative to the page: mirrored, then lifted off
 * black in dark mode with the page. */
function onPage(
  name: string,
  group: string,
  scale: string,
  step: number,
): Token {
  return {
    name,
    group,
    light: `${scale}-${step}`,
    dark: `${scale}-${flip(Math.min(MAX_STEP, step + DARK_LIFT))}`,
  };
}

/** A token that mirrors between modes. */
function mirrored(
  name: string,
  group: string,
  scale: string,
  step: number,
): Token {
  return {
    name,
    group,
    light: `${scale}-${step}`,
    dark: `${scale}-${flip(step)}`,
  };
}

/**
 * Every semantic token for a palette. `bases` gives the light-mode step
 * of each scale's base color; `categories` the category scales in
 * order.
 */
export function semanticTokens(
  palette: Palette,
  bases: Map<string, number>,
  categories: string[] = [],
): Token[] {
  const { aaDistance, k } = palette.range;
  const muted = TOP_SURFACE + aaDistance;
  const strong = TOP_SURFACE + distanceFor(UI_RATIO, k);
  if (muted + DARK_LIFT > MAX_STEP) {
    throw new Error(
      `steps must be ${aaDistance} apart for 4.5:1, too far for text ` +
        `to pass on step ${TOP_SURFACE} surfaces`,
    );
  }
  checkRoles(palette.roles, bases);

  const n = 'neutral';
  const tokens: Token[] = [
    onPage('background', n, n, 0),
    ...Object.entries(SURFACES).map(([name, step]) => onPage(name, n, n, step)),
    onPage('border', n, n, BORDER),
    onPage('border-strong', n, n, strong),
    onPage('text', n, n, Math.max(TEXT, muted)),
    onPage('text-muted', n, n, muted),
    onPage('text-disabled', n, n, DISABLED),
  ];

  // Links take the primary color at text strength; without a primary
  // they match body text. Hover is one step further from the page.
  const primary = palette.roles.find((r) => r.name === 'primary');
  const link = primary
    ? { scale: primary.scale, step: muted }
    : { scale: n, step: Math.max(TEXT, muted) };
  // The focus ring sits on the page or a surface, so it takes the same
  // step as links: 4.5:1 there, above the 3:1 WCAG 1.4.11 asks of it.
  // A solid primary fill can be too light (playground coral-40 is
  // 2.97:1 on white), so rings must not use the fill.
  tokens.push(
    onPage('focus', 'focus', link.scale, link.step),
    onPage('link', 'link', link.scale, link.step),
    onPage(
      'link-hover',
      'link',
      link.scale,
      Math.min(MAX_STEP, link.step + STEP_SIZE),
    ),
  );

  const groups: [string, Role[]][] = [
    ['status', STATUS_ROLES],
    ['brand', palette.roles],
  ];
  for (const [group, roles] of groups) {
    for (const role of roles) {
      const solid = solidStep(bases.get(role.scale)!, aaDistance);
      const s = role.scale;
      tokens.push(
        role.fixed
          ? {
              name: role.name,
              group,
              light: `${s}-${solid.step}`,
              dark: `${s}-${solid.step}`,
            }
          : mirrored(role.name, group, s, solid.step),
        {
          name: `on-${role.name}`,
          group,
          light: solid.label,
          dark: role.fixed ? solid.label : other(solid.label),
        },
        onPage(`${role.name}-text`, group, s, muted),
        onPage(`${role.name}-surface`, group, s, SURFACES['surface-1']),
        onPage(`${role.name}-border`, group, s, BORDER),
      );
    }
  }
  // Categories fill like roles: the brand color itself when a white or
  // black label passes on it, mirrored in dark mode.
  categories.forEach((scale, i) => {
    const solid = solidStep(bases.get(scale)!, aaDistance);
    tokens.push(mirrored(`category-${i + 1}`, 'category', scale, solid.step), {
      name: `on-category-${i + 1}`,
      group: 'category',
      light: solid.label,
      dark: other(solid.label),
    });
  });
  return tokens;
}

function checkRoles(roles: Role[], bases: Map<string, number>): void {
  const taken = new Set([...NEUTRAL_NAMES, ...STATUS_ROLES.map((r) => r.name)]);
  for (const role of roles) {
    if (taken.has(role.name)) {
      throw new Error(`role "${role.name}" is already a semantic token`);
    }
    if (!bases.has(role.scale)) {
      throw new Error(
        `role "${role.name}" uses "${role.scale}", which is not a scale`,
      );
    }
    taken.add(role.name);
  }
}

/** The hex a reference stands for, from the light-mode primitives. */
export function resolve(
  ref: Ref,
  primitives: Map<string, string>,
  palette: Palette,
): string {
  if (ref === 'white') return palette.range.white;
  if (ref === 'black') return palette.range.black;
  const hex = primitives.get(ref);
  if (!hex) throw new Error(`no primitive ${ref}`);
  return hex;
}

/** Pairs a semantic layer promises, with the contrast each must reach:
 * text on every surface, strong borders against every surface, labels
 * on their fills. */
export function promisedPairs(
  tokens: Token[],
): { fg: string; bg: string; ratio: number }[] {
  const names = new Set(tokens.map((t) => t.name));
  const surfaces = ['background', ...Object.keys(SURFACES)];
  const roles = tokens
    .filter((t) => t.group !== 'category')
    .filter((t) => names.has(`on-${t.name}`))
    .map((t) => t.name);
  const onSurfaces = (fg: string, ratio: number, extra: string[] = []) =>
    [...surfaces, ...extra].map((bg) => ({ fg, bg, ratio }));
  return [
    ...onSurfaces(
      'text',
      4.5,
      roles.map((r) => `${r}-surface`),
    ),
    ...onSurfaces('text-muted', 4.5),
    ...onSurfaces('link', 4.5),
    ...onSurfaces('link-hover', 4.5),
    ...onSurfaces('border-strong', UI_RATIO),
    ...onSurfaces('focus', UI_RATIO),
    ...roles.flatMap((r) => [
      ...onSurfaces(`${r}-text`, 4.5, [`${r}-surface`]),
      { fg: `on-${r}`, bg: r, ratio: 4.5 },
    ]),
    ...tokens
      .filter((t) => t.group === 'category' && !t.name.startsWith('on-'))
      .flatMap((t) => [{ fg: `on-${t.name}`, bg: t.name, ratio: 4.5 }]),
  ];
}

/** A token's reference in one mode. */
export function refIn(token: Token, mode: Mode): Ref {
  return mode === 'light' ? token.light : token.dark;
}
