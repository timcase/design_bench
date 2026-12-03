// Reads a <project>.yaml file. Checks syntax only: whether every
// decision the project needs is present is checked by resolveSystem.

import { readdirSync } from 'node:fs';
import { parse } from 'yaml';
import {
  FAMILIES,
  isStyleName,
  type Family,
  type StyleName,
  type Tier,
} from './roles.ts';

export interface Project {
  name: string;
  palette: string | null;
  faces: string[];
  /** The code face; null for none, the default. */
  monospace: string | null;
  fallback: Record<string, string>;
  scale?: { base: number; ratio: number };
  mobile?: { base: number; ratio: number };
  steps?: { low: number; high: number };
  tier?: Tier;
  family: Partial<Record<Family, string>>;
  styles: Partial<Record<StyleName, { step: number; weight: number }>>;
  italic: Record<string, StyleName>;
  minimumOk: boolean | undefined;
  static: Record<string, boolean>;
  fakeItalic: Record<string, 'allowed' | 'blocked'>;
  overrides: {
    lineheight: Partial<Record<StyleName, number>>;
    letterspacing: Partial<Record<StyleName, number>>;
    numerals?: 'everywhere' | 'data' | 'proportional';
    muted: StyleName[];
    bold?: number;
  };
}

export class ProjectError extends Error {
  /** Where in the file, as keys from the top (`styles.Body M`). */
  path: string;
  constructor(message: string, path: string) {
    super(path ? `${path}: ${message}` : message);
    this.path = path;
  }
}

const TIERS: Tier[] = ['minimum', 'default', 'maximum'];
const NUMERALS = {
  'tabular everywhere': 'everywhere',
  'tabular in data': 'data',
  proportional: 'proportional',
} as const;
const KEYS = [
  'palette',
  'faces',
  'monospace',
  'scale',
  'scale mobile',
  'steps',
  'tier',
  'families',
  'styles',
  'italics',
  'minimum size',
  'numerals',
  'bold',
];
/** Settings of one style, written under it in `styles`. */
const STYLE_KEYS = ['step', 'weight', 'lineheight', 'letterspacing', 'muted'];
const FACE_KEYS = ['fallback', 'static', 'fake italic'];

type Fields = Record<string, unknown>;

function isFields(v: unknown): v is Fields {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Reads a <project>.yaml file:
 *
 *     palette: corpo                 # optional
 *     faces:                         # in order; one or more
 *       Inter:
 *         fallback: neo-grotesque
 *         static: yes                # font-triggered checks, when asked
 *         fake italic: blocked
 *     monospace: none                # the default; or a face
 *     scale: 16px 1.2                # body size and ratio
 *     scale mobile: 16px 1.125
 *     steps: -2 +7
 *     tier: maximum
 *     families: { Body: Inter }      # with two or more faces
 *     styles:                        # step and weight, or a group
 *       Body S: -1 400
 *       Body M:                      # with overrides
 *         step: 0
 *         weight: 400
 *         lineheight: 1.6
 *         letterspacing: -0.01
 *         muted: yes
 *     italics: { Caption: Body M }
 *     minimum size: ok
 *     numerals: tabular everywhere   # overrides
 *     bold: 600
 */
export function parseProject(name: string, text: string): Project {
  const p: Project = {
    name,
    palette: null,
    faces: [],
    monospace: null,
    fallback: {},
    family: {},
    styles: {},
    italic: {},
    minimumOk: undefined,
    static: {},
    fakeItalic: {},
    overrides: { lineheight: {}, letterspacing: {}, muted: [] },
  };

  let doc: unknown;
  try {
    doc = parse(text) ?? {};
  } catch (e) {
    throw new ProjectError((e as Error).message, '');
  }
  if (!isFields(doc)) throw new ProjectError('expected key: value lines', '');

  const fail = (path: string, why: string): never => {
    throw new ProjectError(why, path);
  };
  const text1 = (path: string, v: unknown): string =>
    typeof v === 'string' || typeof v === 'number'
      ? String(v).trim()
      : fail(path, `expected a value, not ${JSON.stringify(v)}`);
  const fields = (path: string, v: unknown): Fields =>
    isFields(v) ? v : fail(path, 'expected a list of name: value lines');
  const style = (path: string, s: string): StyleName =>
    isStyleName(s) ? s : fail(path, `unknown style "${s}"`);
  const num = (path: string, v: unknown): number => {
    const s = text1(path, v);
    if (s === '') fail(path, 'missing number');
    const n = Number(s.replace(/px$/, ''));
    return Number.isFinite(n) ? n : fail(path, `"${s}" is not a number`);
  };
  const pair = (path: string, v: unknown): [number, number] => {
    const parts = text1(path, v).split(/\s+/);
    if (parts.length !== 2) fail(path, 'expected two values');
    return [num(path, parts[0]), num(path, parts[1])];
  };
  const choice = <T extends string>(path: string, v: unknown, options: T[]) => {
    const s = text1(path, v);
    return (options as string[]).includes(s)
      ? (s as T)
      : fail(path, `expected one of ${options.join(', ')}`);
  };
  const yesNo = (path: string, v: unknown): boolean =>
    typeof v === 'boolean' ? v : choice(path, v, ['yes', 'no']) === 'yes';

  /** One style: "step weight", or a group with overrides too. */
  const readStyle = (path: string, name: StyleName, v: unknown) => {
    if (typeof v === 'string') {
      const [step, weight] = pair(path, v);
      p.styles[name] = { step, weight };
      return;
    }
    const f = fields(path, v);
    for (const key of Object.keys(f)) {
      if (!STYLE_KEYS.includes(key)) {
        fail(
          `${path}.${key}`,
          `unknown key; expected ${STYLE_KEYS.join(', ')}`,
        );
      }
    }
    for (const key of ['step', 'weight']) {
      if (f[key] === undefined || f[key] === null) {
        fail(`${path}.${key}`, 'missing');
      }
    }
    p.styles[name] = {
      step: num(`${path}.step`, f.step),
      weight: num(`${path}.weight`, f.weight),
    };
    for (const key of ['lineheight', 'letterspacing'] as const) {
      if (f[key] !== undefined && f[key] !== null) {
        p.overrides[key][name] = num(`${path}.${key}`, f[key]);
      }
    }
    if (
      f.muted !== undefined &&
      f.muted !== null &&
      yesNo(`${path}.muted`, f.muted)
    ) {
      p.overrides.muted.push(name);
    }
  };

  /** One face's settings, under faces or monospace. */
  const face = (section: string, family: string, v: unknown) => {
    const path = `${section}.${family}`;
    const f = v === null ? {} : fields(path, v);
    for (const [key, value] of Object.entries(f)) {
      const at = `${path}.${key}`;
      if (key === 'fallback') p.fallback[family] = text1(at, value);
      else if (key === 'static') p.static[family] = yesNo(at, value);
      else if (key === 'fake italic') {
        p.fakeItalic[family] = choice(at, value, ['allowed', 'blocked']);
      } else {
        fail(at, `unknown key; expected ${FACE_KEYS.join(', ')}`);
      }
    }
  };

  for (const [key, v] of Object.entries(doc)) {
    if (['lineheight', 'letterspacing', 'muted'].includes(key)) {
      fail(key, 'now set per style, under styles (see template.yaml)');
    }
    if (!KEYS.includes(key)) fail(key, 'unknown key');
    if (v === null || v === undefined) continue;
    if (key === 'palette') p.palette = text1(key, v);
    else if (key === 'faces') {
      for (const [family, f] of Object.entries(fields(key, v))) {
        p.faces.push(family);
        face(key, family, f);
      }
    } else if (key === 'monospace') {
      if (v === 'none') p.monospace = null;
      else {
        const entries = Object.entries(fields(key, v));
        if (entries.length !== 1) fail(key, 'expected none or one face');
        const [[family, f]] = entries;
        p.monospace = family;
        face(key, family, f);
      }
    } else if (key === 'scale' || key === 'scale mobile') {
      const [base, ratio] = pair(key, v);
      if (base <= 0 || ratio <= 0) fail(key, 'base and ratio must be positive');
      p[key === 'scale' ? 'scale' : 'mobile'] = { base, ratio };
    } else if (key === 'steps') {
      const [low, high] = pair(key, v);
      p.steps = { low, high };
    } else if (key === 'tier') p.tier = choice(key, v, TIERS);
    else if (key === 'families') {
      for (const [fam, f] of Object.entries(fields(key, v))) {
        const at = `${key}.${fam}`;
        p.family[choice(at, fam, FAMILIES)] = text1(at, f);
      }
    } else if (key === 'styles') {
      for (const [s, f] of Object.entries(fields(key, v))) {
        readStyle(`${key}.${s}`, style(`${key}.${s}`, s), f);
      }
    } else if (key === 'italics') {
      for (const [variant, base] of Object.entries(fields(key, v))) {
        const at = `${key}.${variant}`;
        if (!/^[A-Za-z][A-Za-z0-9-]*$/.test(variant)) {
          fail(at, 'a variant name must be one word (letters, digits, -)');
        }
        p.italic[variant] = style(at, text1(at, base));
      }
    } else if (key === 'minimum size') {
      p.minimumOk = choice(key, v, ['ok']) === 'ok';
    } else if (key === 'numerals') {
      const k = choice(key, v, Object.keys(NUMERALS));
      p.overrides.numerals = NUMERALS[k as keyof typeof NUMERALS];
    } else if (key === 'bold') p.overrides.bold = num(key, v);
  }
  return p;
}

/** Every <name>.yaml file in a folder. */
export function projectFiles(dir: URL): { name: string; path: URL }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.yaml'))
    .sort()
    .map((f) => ({
      name: f.slice(0, -'.yaml'.length),
      path: new URL(f, dir),
    }));
}
