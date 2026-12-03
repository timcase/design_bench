// Applies the method's rules to a project and its font facts. Every
// project decision must come from the file: anything missing is
// collected and reported together, never filled in.

import { fallbacksFor } from './fallbacks.ts';
import type { FontFacts } from './fonts.ts';
import type { Project } from './project.ts';
import {
  FAMILY_LINE_HEIGHT,
  TIERS,
  familyOf,
  styleSlug,
  type StyleName,
} from './roles.ts';
import { fluidSize, stepName } from './scale.ts';

export interface FaceSystem {
  family: string;
  facts: FontFacts;
  category: string;
  token: string;
  weights: number[];
  static: boolean;
  italic: 'real' | 'blocked' | 'allowed';
  fallbacks: ReturnType<typeof fallbacksFor>;
  preload: boolean;
  monospace: boolean;
}

export interface ResolvedStyle {
  name: StyleName;
  slug: string;
  face: string;
  step: number;
  weight: number;
  lineHeight: number;
  letterSpacing: number;
  muted: boolean;
}

export interface System {
  project: Project;
  faces: FaceSystem[];
  bodyFace: string;
  sizes: {
    step: number;
    name: string;
    mobile: number;
    desktop: number;
    css: string;
  }[];
  lineHeights: number[];
  styles: ResolvedStyle[];
  variants: { name: string; base: StyleName }[];
  numerals: 'everywhere' | 'data' | 'proportional';
  smallest: { mobile: number; desktop: number };
  warnings: string[];
}

export class MissingDecisionError extends Error {
  missing: string[];
  constructor(project: string, missing: string[]) {
    super(
      `${project}.yaml is missing decisions:\n` +
        missing.map((m) => `  - ${m}`).join('\n'),
    );
    this.missing = missing;
  }
}

const DEFAULT_BOLD = 700;

/** Where a face's settings sit in the project file. */
function faceKey(p: Project, face: string): string {
  return `${face === p.monospace ? 'monospace' : 'faces'}.${face}`;
}

/** The weights a face can provide, as a description and a test. */
function weightRange(f: FontFacts): {
  text: string;
  has: (w: number) => boolean;
} {
  const wght = f.axes.wght;
  if (wght) {
    return {
      text: `${wght.min}-${wght.max}`,
      has: (w) => w >= wght.min && w <= wght.max,
    };
  }
  const list = Object.keys(f.statics).map(Number);
  return { text: list.join(', '), has: (w) => list.includes(w) };
}

export function resolveSystem(
  project: Project,
  facts: Map<string, FontFacts>,
): System {
  const p = project;
  const missing: string[] = [];
  const need = (ok: unknown, what: string) => {
    if (ok === undefined) missing.push(what);
  };

  if (p.faces.length === 0) missing.push('faces: (at least one)');
  need(p.monospace, 'monospace: (a face or none)');
  need(p.scale, 'scale: <base>px <ratio>');
  need(p.mobile, 'scale mobile: <base>px <ratio>');
  need(p.steps, 'steps: <lowest> <highest>');
  need(p.tier, 'tier: minimum, default or maximum');
  need(p.minimumOk, 'minimum size: ok');

  const allFaces = p.monospace ? [...p.faces, p.monospace] : [...p.faces];
  for (const face of allFaces) {
    if (!facts.has(face)) missing.push(`font facts for "${face}"`);
    need(p.fallback[face], `${faceKey(p, face)}.fallback: <category>`);
  }

  // Which face each family uses.
  const faceOf = (style: StyleName): string | undefined => {
    if (p.faces.length === 1) return p.faces[0];
    return p.family[familyOf(style)];
  };
  const tierStyles = p.tier ? TIERS[p.tier] : [];
  // Font checks depend on faces, families and styles, so they only run
  // when those are complete; other gaps don't hide them.
  const factsMissing = allFaces.some((f) => !facts.has(f));
  const beforeStyles = missing.length;
  for (const [fam, face] of Object.entries(p.family)) {
    if (face !== undefined && !p.faces.includes(face)) {
      missing.push(`families.${fam}: "${face}" is not one of the faces`);
    }
  }
  if (p.faces.length > 1) {
    const families = [...new Set(tierStyles.map(familyOf))];
    for (const fam of families) {
      const face = p.family[fam];
      if (face === undefined) missing.push(`families.${fam}: <face>`);
    }
  }

  // Styles.
  const styles: ResolvedStyle[] = [];
  if (p.tier) {
    for (const name of Object.keys(p.styles) as StyleName[]) {
      if (!tierStyles.includes(name)) {
        missing.push(`styles.${name}: not in the ${p.tier} tier`);
      }
    }
    for (const name of tierStyles) {
      const s = p.styles[name];
      if (!s) {
        missing.push(`styles.${name}: <step> <weight>`);
        continue;
      }
      if (p.steps && (s.step < p.steps.low || s.step > p.steps.high)) {
        missing.push(`styles.${name}: step ${s.step} is outside the scale`);
      }
      const face = faceOf(name);
      const f = face && facts.get(face);
      if (!face || !f) continue;
      const range = weightRange(f);
      if (!range.has(s.weight)) {
        missing.push(
          `styles.${name}: ${face} has no weight ${s.weight} ` +
            `(${face} weights: ${range.text})`,
        );
      }
      styles.push({
        name,
        slug: styleSlug(name),
        face,
        step: s.step,
        weight: s.weight,
        lineHeight:
          p.overrides.lineheight[name] ?? FAMILY_LINE_HEIGHT[familyOf(name)],
        letterSpacing: p.overrides.letterspacing[name] ?? 0,
        muted: p.overrides.muted.includes(name),
      });
    }
  }

  // Faces.
  const stylesComplete = !factsMissing && missing.length === beforeStyles;
  const bodyFace =
    (p.faces.length === 1 ? p.faces[0] : p.family.Body) ?? p.faces[0] ?? '';
  const bold = p.overrides.bold ?? DEFAULT_BOLD;
  const bodyFacts = facts.get(bodyFace);
  if (stylesComplete && bodyFacts && !weightRange(bodyFacts).has(bold)) {
    const range = weightRange(bodyFacts).text;
    missing.push(
      `bold: ${bodyFace} has no weight ${bold} ` +
        `(${bodyFace} weights: ${range}); set bold: to one it has`,
    );
  }
  const faces: FaceSystem[] = [];
  const warnings: string[] = [];
  for (const family of allFaces) {
    const f = facts.get(family);
    const category = p.fallback[family];
    if (!f || !category) continue;
    const monospace = family === p.monospace;
    const used = styles.filter((s) => s.face === family);
    const weights = new Set(used.map((s) => s.weight));
    if (family === bodyFace) weights.add(bold);
    if (monospace) {
      weights.add(400);
      if (weightRange(f).has(bold)) weights.add(bold);
    }
    const variable = Object.keys(f.axes).length > 0;
    let isStatic = !variable;
    if (variable && weights.size > 0 && weights.size <= 2) {
      const answer = p.static[family];
      if (answer === undefined && stylesComplete) {
        missing.push(`${faceKey(p, family)}.static: yes or no`);
      }
      isStatic = answer ?? false;
    }
    let italic: FaceSystem['italic'] = 'real';
    if (!f.italic) {
      const answer = p.fakeItalic[family];
      if (answer === undefined && used.length > 0 && stylesComplete) {
        missing.push(`${faceKey(p, family)}.fake italic: allowed or blocked`);
      }
      italic = answer ?? 'allowed';
    }
    const fallbacks = fallbacksFor(family, category, f.metrics);
    if (fallbacks.dropped.length > 0) {
      warnings.push(
        `${family}: no metrics for ${fallbacks.dropped.join(', ')}; ` +
          'left out of the fallbacks',
      );
    }
    if (!monospace && (weights.size < 2 || weights.size > 4)) {
      warnings.push(
        `${family} uses ${weights.size} weights; the method allows 2 to 4`,
      );
    }
    faces.push({
      family,
      facts: f,
      category,
      token: `--font-${category}`,
      weights: [...weights].sort((a, b) => a - b),
      static: isStatic,
      italic,
      fallbacks,
      preload: used.length > 0,
      monospace,
    });
  }

  // Two faces may not share a family token.
  const byToken = new Map<string, string[]>();
  for (const f of faces) {
    byToken.set(f.token, [...(byToken.get(f.token) ?? []), f.family]);
  }
  for (const [token, names] of byToken) {
    if (names.length > 1) {
      missing.push(
        `fallback: ${names.join(' and ')} share the category ` +
          `${token.slice('--font-'.length)}; pick different categories`,
      );
    }
  }

  // Italic variants need a face that can render italics.
  const variants = Object.entries(p.italic).map(([name, base]) => ({
    name,
    base,
  }));
  for (const v of variants) {
    const base = styles.find((s) => s.name === v.base);
    if (!base) {
      missing.push(`italics.${v.name}: ${v.base} is not one of the styles`);
      continue;
    }
    const face = faces.find((f) => f.family === base.face);
    if (face?.italic === 'blocked') {
      missing.push(
        `italics.${v.name}: ${v.base} uses ${base.face}, which has no ` +
          'italic and fake italics are blocked',
      );
    }
  }

  if (missing.length > 0) throw new MissingDecisionError(p.name, missing);

  const mobile = p.mobile!;
  const desktop = p.scale!;
  const sizes = [];
  for (let step = p.steps!.low; step <= p.steps!.high; step++) {
    const size = fluidSize(mobile, desktop, step);
    sizes.push({ step, name: stepName(step), ...size });
  }
  const lowest = Math.min(...styles.map((s) => s.step));
  const smallest = fluidSize(mobile, desktop, lowest);

  return {
    project: p,
    faces,
    bodyFace,
    sizes,
    lineHeights: [...new Set(styles.map((s) => s.lineHeight))].sort(
      (a, b) => a - b,
    ),
    styles,
    variants,
    numerals: p.overrides.numerals ?? 'data',
    smallest: { mobile: smallest.mobile, desktop: smallest.desktop },
    warnings,
  };
}
