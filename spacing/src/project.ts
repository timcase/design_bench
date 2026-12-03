// Reads a <project>_spacing file and the two scale lines of the
// typography project it names.

import { readdirSync } from 'node:fs';

export const PRESETS = {
  compact: 0.8,
  default: 1,
  comfortable: 1.2,
  spacious: 1.4,
} as const;
export type Preset = keyof typeof PRESETS;

export const DENSITY_RANGE = { lo: 0.75, hi: 1.5 };

export interface Project {
  name: string;
  typography: string;
  density: { name: Preset | 'custom'; value: number };
  /** Spacing ratio overrides; undefined means derive from type. */
  ratio?: number;
  ratioMobile?: number;
}

export interface TypeScale {
  desktop: { base: number; ratio: number };
  mobile: { base: number; ratio: number };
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

function num(l: Line, s: string): number {
  const v = s.trim() === '' ? NaN : Number(s.replace(/px$/, ''));
  if (!Number.isFinite(v)) {
    throw new ProjectError(`"${s}" is not a number in "${l.text}"`, l.n);
  }
  return v;
}

export function parseProject(name: string, text: string): Project {
  let typography: string | undefined;
  let density: Project['density'] = { name: 'default', value: 1 };
  let ratio: number | undefined;
  let ratioMobile: number | undefined;

  for (const l of lines(text)) {
    const fail = (why: string): never => {
      throw new ProjectError(`${why} in "${l.text}"`, l.n);
    };
    if (l.key === 'typography') {
      if (!l.value) fail('missing project name');
      typography = l.value;
    } else if (l.key === 'density') {
      if (l.value in PRESETS) {
        const p = l.value as Preset;
        density = { name: p, value: PRESETS[p] };
      } else {
        const v = num(l, l.value);
        if (v < DENSITY_RANGE.lo || v > DENSITY_RANGE.hi) {
          fail(
            `density must be a preset (${Object.keys(PRESETS).join(', ')})` +
              ` or a number from ${DENSITY_RANGE.lo} to ${DENSITY_RANGE.hi}`,
          );
        }
        density = { name: 'custom', value: v };
      }
    } else if (l.key === 'ratio' || l.key === 'ratio mobile') {
      const v = num(l, l.value);
      if (v <= 1) fail('ratio must be greater than 1');
      if (l.key === 'ratio') ratio = v;
      else ratioMobile = v;
    } else fail(`unknown key "${l.key}"`);
  }
  if (typography === undefined) {
    throw new ProjectError('missing "typography: <project>"', 1);
  }
  return { name, typography, density, ratio, ratioMobile };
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

/** The "scale" and "scale mobile" lines of a typography <name>.yaml file. */
export function parseTypeScale(text: string): TypeScale {
  const found: Partial<TypeScale> = {};
  for (const l of lines(topLevel(text))) {
    if (l.key !== 'scale' && l.key !== 'scale mobile') continue;
    const parts = l.value.split(/\s+/);
    if (parts.length !== 2) {
      throw new ProjectError(`expected two values in "${l.text}"`, l.n);
    }
    const [base, ratio] = parts.map((s) => num(l, s));
    found[l.key === 'scale' ? 'desktop' : 'mobile'] = { base, ratio };
  }
  if (!found.desktop || !found.mobile) {
    throw new Error(
      'typography project needs "scale:" and "scale mobile:" lines',
    );
  }
  return found as TypeScale;
}

/** Every <name>_spacing file in a folder. */
export function projectFiles(dir: URL): { name: string; path: URL }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('_spacing'))
    .sort()
    .map((f) => ({
      name: f.replace(/_spacing$/, ''),
      path: new URL(f, dir),
    }));
}
