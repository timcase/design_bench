// Reads a config/sizing.yaml file, and the body sizes of
// config/typography.yaml with typography's own parser. See
// sizing_decisions.md for what each choice means.

import { parse } from 'yaml';
import {
  parseProject as parseTypography,
} from '../../typography/src/project.ts';

export const TARGETS = { small: 32, medium: 40, large: 56 } as const;
export const PAGES = { narrow: '64rem', medium: '80rem', full: 'none' };
/** A custom target must be within this range, in px. */
export const TARGET_RANGE = { lo: 24, hi: 80 };

export interface Project {
  name: string;
  /** Control height for mouse users, at the body size of a 360px screen. */
  target: { name: keyof typeof TARGETS | 'custom'; px: number };
  page: { name: keyof typeof PAGES; css: string };
}

/** Body text size in px at a 360px and a 1240px screen. */
export interface BodySize {
  mobile: number;
  desktop: number;
}

export class ProjectError extends Error {
  /** Where in the file, as keys from the top; '' for the whole file. */
  path: string;
  constructor(message: string, path: string) {
    super(path ? `${path}: ${message}` : message);
    this.path = path;
  }
}

/** Keys other tools' files used to be named in; now read from the
 * project folder instead. */
const REMOVED = ['typography'];

/** The file's top-level keys, checked against `known`. An empty key
 * counts as left out. */
function readFields(text: string, known: string[]): Record<string, unknown> {
  let doc: unknown;
  try {
    doc = parse(text) ?? {};
  } catch (e) {
    throw new ProjectError((e as Error).message, '');
  }
  if (typeof doc !== 'object' || doc === null || Array.isArray(doc)) {
    throw new ProjectError('expected key: value lines', '');
  }
  const fields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(doc)) {
    if (REMOVED.includes(key)) {
      throw new ProjectError(
        'is no longer used; each project folder has one ' +
          `${key === 'palette' ? 'color' : key}.yaml, read automatically`,
        key,
      );
    }
    if (!known.includes(key)) {
      throw new ProjectError(`unknown key; expected ${known.join(', ')}`, key);
    }
    if (value !== null) fields[key] = value;
  }
  return fields;
}

/** A one-word or numeric value as text. */
function word(path: string, v: unknown): string {
  if (typeof v === 'string' || typeof v === 'number') return String(v).trim();
  throw new ProjectError(`expected a value, not ${JSON.stringify(v)}`, path);
}

const px = (s: string) => (/^\d+(\.\d+)?(px)?$/.test(s) ? parseFloat(s) : NaN);

export function parseProject(name: string, text: string): Project {
  const f = readFields(text, ['target', 'page']);

  let target: Project['target'] = { name: 'medium', px: TARGETS.medium };
  if (f.target !== undefined) {
    const v = word('target', f.target);
    const fail = (why: string): never => {
      throw new ProjectError(why, 'target');
    };
    if (v in TARGETS) {
      const t = v as keyof typeof TARGETS;
      target = { name: t, px: TARGETS[t] };
    } else {
      const n = px(v);
      if (Number.isNaN(n))
        fail('must be small, medium or large, or a px number');
      if (n < TARGET_RANGE.lo) {
        fail(`must be at least ${TARGET_RANGE.lo}px (WCAG 2.5.8)`);
      }
      if (n > TARGET_RANGE.hi) {
        fail(`over ${TARGET_RANGE.hi}px is probably a typo`);
      }
      target = { name: 'custom', px: n };
    }
  }

  let page: Project['page'] = { name: 'medium', css: PAGES.medium };
  if (f.page !== undefined) {
    const v = word('page', f.page);
    if (!(v in PAGES)) {
      throw new ProjectError('must be narrow, medium or full', 'page');
    }
    const p = v as keyof typeof PAGES;
    page = { name: p, css: PAGES[p] };
  }
  return { name, target, page };
}

/** Body sizes from a config/typography.yaml file. */
export function parseTypeScale(text: string): BodySize {
  const t = parseTypography('typography', text);
  if (!t.scale || !t.mobile) {
    throw new Error('typography.yaml needs "scale:" and "scale mobile:"');
  }
  return { desktop: t.scale.base, mobile: t.mobile.base };
}
