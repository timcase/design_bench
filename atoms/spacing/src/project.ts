// Reads a config/spacing.yaml file, and the type scale of
// config/typography.yaml with typography's own parser.

import { parse } from 'yaml';
import {
  parseProject as parseTypography,
} from '../../typography/src/project.ts';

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

function num(path: string, v: unknown): number {
  const s = word(path, v);
  const n = s === '' ? NaN : Number(s.replace(/px$/, ''));
  if (!Number.isFinite(n)) {
    throw new ProjectError(`"${s}" is not a number`, path);
  }
  return n;
}

export function parseProject(name: string, text: string): Project {
  const f = readFields(text, ['density', 'ratio', 'ratio mobile']);

  let density: Project['density'] = { name: 'default', value: 1 };
  if (f.density !== undefined) {
    const v = word('density', f.density);
    if (v in PRESETS) {
      const p = v as Preset;
      density = { name: p, value: PRESETS[p] };
    } else {
      const n = num('density', v);
      if (n < DENSITY_RANGE.lo || n > DENSITY_RANGE.hi) {
        throw new ProjectError(
          `must be a preset (${Object.keys(PRESETS).join(', ')})` +
            ` or a number from ${DENSITY_RANGE.lo} to ${DENSITY_RANGE.hi}`,
          'density',
        );
      }
      density = { name: 'custom', value: n };
    }
  }

  const ratioAt = (key: 'ratio' | 'ratio mobile') => {
    if (f[key] === undefined) return undefined;
    const n = num(key, f[key]);
    if (n <= 1) throw new ProjectError('must be greater than 1', key);
    return n;
  };
  return {
    name,
    density,
    ratio: ratioAt('ratio'),
    ratioMobile: ratioAt('ratio mobile'),
  };
}

/** The type scale of a config/typography.yaml file. */
export function parseTypeScale(text: string): TypeScale {
  const t = parseTypography('typography', text);
  if (!t.scale || !t.mobile) {
    throw new Error('typography.yaml needs "scale:" and "scale mobile:"');
  }
  return { desktop: t.scale, mobile: t.mobile };
}
