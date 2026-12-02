// Reads a <project>_typography file. Checks syntax only: whether every
// decision the project needs is present is checked by resolveSystem.

import { readdirSync } from 'node:fs';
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
  /** null means "none"; undefined means not answered. */
  monospace: string | null | undefined;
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
  line: number;
  constructor(message: string, line: number) {
    super(`line ${line}: ${message}`);
    this.line = line;
  }
}

const TIERS: Tier[] = ['minimum', 'default', 'maximum'];
const NUMERALS = {
  'tabular everywhere': 'everywhere',
  'tabular in data': 'data',
  proportional: 'proportional',
} as const;

export function parseProject(name: string, text: string): Project {
  const p: Project = {
    name,
    palette: null,
    faces: [],
    monospace: undefined,
    fallback: {},
    family: {},
    styles: {},
    italic: {},
    minimumOk: undefined,
    static: {},
    fakeItalic: {},
    overrides: { lineheight: {}, letterspacing: {}, muted: [] },
  };

  text.split('\n').forEach((raw, i) => {
    const n = i + 1;
    const line = raw.replace(/#.*/, '').trim();
    if (!line) return;
    const colon = line.indexOf(':');
    if (colon < 0) throw new ProjectError(`expected "key: value"`, n);
    const key = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim();
    const fail = (why: string): never => {
      throw new ProjectError(`${why} in "${line}"`, n);
    };
    const style = (s: string): StyleName =>
      isStyleName(s) ? s : fail(`unknown style "${s}"`);
    const num = (s: string): number => {
      if (s.trim() === '') fail('missing number');
      const v = Number(s.replace(/px$/, ''));
      return Number.isFinite(v) ? v : fail(`"${s}" is not a number`);
    };
    const pair = (s: string) => {
      const parts = s.split(/\s+/);
      if (parts.length !== 2) fail('expected two values');
      return parts.map(num) as [number, number];
    };
    const choice = <T extends string>(s: string, options: T[]): T =>
      (options as string[]).includes(s)
        ? (s as T)
        : fail(`expected one of ${options.join(', ')}`);

    let m: RegExpMatchArray | null;
    if (key === 'palette') p.palette = value;
    else if (key === 'face') p.faces.push(value);
    else if (key === 'monospace') {
      p.monospace = value === 'none' ? null : value;
    } else if ((m = key.match(/^fallback (.+)$/))) p.fallback[m[1]] = value;
    else if (key === 'scale' || key === 'scale mobile') {
      const [base, ratio] = pair(value);
      if (base <= 0 || ratio <= 0) fail('base and ratio must be positive');
      p[key === 'scale' ? 'scale' : 'mobile'] = { base, ratio };
    } else if (key === 'steps') {
      const [low, high] = pair(value);
      p.steps = { low, high };
    } else if (key === 'tier') p.tier = choice(value, TIERS);
    else if ((m = key.match(/^family (.+)$/))) {
      const family = choice(m[1], FAMILIES);
      p.family[family] = value;
    } else if ((m = key.match(/^style (.+)$/))) {
      const [step, weight] = pair(value);
      p.styles[style(m[1])] = { step, weight };
    } else if ((m = key.match(/^italic (.+)$/))) {
      if (!/^[A-Za-z][A-Za-z0-9-]*$/.test(m[1])) {
        fail(`variant name "${m[1]}" must be one word (letters, digits, -)`);
      }
      p.italic[m[1]] = style(value);
    } else if (key === 'minimum size') {
      p.minimumOk = choice(value, ['ok']) === 'ok';
    } else if ((m = key.match(/^static (.+)$/))) {
      p.static[m[1]] = choice(value, ['yes', 'no']) === 'yes';
    } else if ((m = key.match(/^fake italic (.+)$/))) {
      p.fakeItalic[m[1]] = choice(value, ['allowed', 'blocked']);
    } else if ((m = key.match(/^lineheight (.+)$/))) {
      p.overrides.lineheight[style(m[1])] = num(value);
    } else if ((m = key.match(/^letterspacing (.+)$/))) {
      p.overrides.letterspacing[style(m[1])] = num(value);
    } else if (key === 'numerals') {
      const k = choice(value, Object.keys(NUMERALS));
      p.overrides.numerals = NUMERALS[k as keyof typeof NUMERALS];
    } else if (key === 'muted') {
      p.overrides.muted = value.split(',').map((s) => style(s.trim()));
    } else if (key === 'bold') p.overrides.bold = num(value);
    else fail(`unknown key "${key}"`);
  });
  return p;
}

/** Every <name>_typography file in a folder. */
export function projectFiles(dir: URL): { name: string; path: URL }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('_typography'))
    .sort()
    .map((f) => ({
      name: f.replace(/_typography$/, ''),
      path: new URL(f, dir),
    }));
}
