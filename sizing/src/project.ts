// Reads a <project>_sizing file and the body sizes of the typography
// project it names. See sizing_decisions.md for what each choice means.

import { readdirSync } from 'node:fs';

export const TARGETS = { small: 32, medium: 40, large: 56 } as const;
export const PAGES = { narrow: '64rem', medium: '80rem', full: 'none' };
/** A custom target must be within this range, in px. */
export const TARGET_RANGE = { lo: 24, hi: 80 };

export interface Project {
  name: string;
  typography: string;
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
  line: number;
  constructor(message: string, line: number) {
    super(`line ${line}: ${message}`);
    this.line = line;
  }
}

interface Line {
  n: number;
  key: string;
  value: string;
  text: string;
}

function lines(text: string): Line[] {
  const out: Line[] = [];
  text.split('\n').forEach((raw, i) => {
    const line = raw.replace(/#.*/, '').trim();
    if (!line) return;
    const colon = line.indexOf(':');
    if (colon < 0) throw new ProjectError('expected "key: value"', i + 1);
    out.push({
      n: i + 1,
      key: line.slice(0, colon).trim(),
      value: line.slice(colon + 1).trim(),
      text: line,
    });
  });
  return out;
}

const px = (s: string) => (/^\d+(\.\d+)?(px)?$/.test(s) ? parseFloat(s) : NaN);

export function parseProject(name: string, text: string): Project {
  let typography: string | undefined;
  let target: Project['target'] = { name: 'medium', px: TARGETS.medium };
  let page: Project['page'] = { name: 'medium', css: PAGES.medium };

  for (const l of lines(text)) {
    const fail = (why: string): never => {
      throw new ProjectError(`${why} in "${l.text}"`, l.n);
    };
    if (l.key === 'typography') {
      if (!l.value) fail('missing project name');
      typography = l.value;
    } else if (l.key === 'target') {
      if (l.value in TARGETS) {
        const t = l.value as keyof typeof TARGETS;
        target = { name: t, px: TARGETS[t] };
      } else {
        const v = px(l.value);
        if (Number.isNaN(v)) {
          fail('target must be small, medium or large, or a px number');
        }
        if (v < TARGET_RANGE.lo) {
          fail(`target must be at least ${TARGET_RANGE.lo}px (WCAG 2.5.8)`);
        }
        if (v > TARGET_RANGE.hi) {
          fail(`target over ${TARGET_RANGE.hi}px is probably a typo`);
        }
        target = { name: 'custom', px: v };
      }
    } else if (l.key === 'page') {
      if (!(l.value in PAGES)) fail('page must be narrow, medium or full');
      const p = l.value as keyof typeof PAGES;
      page = { name: p, css: PAGES[p] };
    } else fail(`unknown key "${l.key}"`);
  }
  if (typography === undefined) {
    throw new ProjectError('missing "typography: <project>"', 1);
  }
  return { name, typography, target, page };
}

/** A typography project file with only its top-level lines: nested YAML
 * (faces, styles …) blanked out, keeping line numbers, and quotes
 * dropped from values. */
function topLevel(text: string): string {
  return text
    .split('\n')
    .map((l) => (/^[\s-]/.test(l) ? '' : l))
    .map((l) => l.replace(/:\s*(["'])(.*)\1\s*$/, ': $2'))
    .join('\n');
}

/** Body sizes from the "scale" lines of a typography <name>.yaml file. */
export function parseTypeScale(text: string): BodySize {
  const found: Partial<BodySize> = {};
  for (const l of lines(topLevel(text))) {
    if (l.key !== 'scale' && l.key !== 'scale mobile') continue;
    const base = px(l.value.split(/\s+/)[0]);
    if (Number.isNaN(base)) {
      throw new ProjectError(`expected a body size in "${l.text}"`, l.n);
    }
    found[l.key === 'scale' ? 'desktop' : 'mobile'] = base;
  }
  if (found.desktop === undefined || found.mobile === undefined) {
    throw new Error(
      'typography project needs "scale:" and "scale mobile:" lines',
    );
  }
  return found as BodySize;
}

/** Every <name>_sizing file in a folder. */
export function projectFiles(dir: URL): { name: string; path: URL }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('_sizing'))
    .sort()
    .map((f) => ({
      name: f.replace(/_sizing$/, ''),
      path: new URL(f, dir),
    }));
}
