// Reads a <project>_imagery file. See imagery_decisions.md for what
// each choice means.

import { readdirSync } from 'node:fs';
import {
  MEDIUMS,
  type Medium,
  MOMENTS,
  type Moment,
  PATTERNS,
  type Pattern,
  TRAITS,
  TREATMENTS,
  type Treatment,
} from './imagery.ts';

export interface Project {
  name: string;
  moments: Map<Moment, Medium>;
  mediums: Medium[];
  treatment: Treatment;
  treatmentColours: string[];
  treatmentLine: number;
  grain: boolean;
  blurPreview: boolean;
  pattern: Pattern;
  traits: Record<string, Record<string, string[]>>;
  references: string[];
  avoid: string[];
}

export class ProjectError extends Error {
  line: number;
  constructor(message: string, line: number) {
    super(`line ${line}: ${message}`);
    this.line = line;
  }
}

const list = (value: string) =>
  value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

const or = (words: readonly string[]) =>
  `${words.slice(0, -1).join(', ')} or ${words.at(-1)}`;

export function parseProject(name: string, text: string): Project {
  const p: Project = {
    name,
    moments: new Map(),
    mediums: [],
    treatment: 'natural',
    treatmentColours: [],
    treatmentLine: 0,
    grain: false,
    blurPreview: false,
    pattern: 'grid',
    traits: { photography: {}, illustration: {} },
    references: [],
    avoid: [],
  };
  let patternLine = 0;
  const traitLines: [medium: string, line: number][] = [];

  text.split('\n').forEach((raw, i) => {
    const n = i + 1;
    const line = raw.replace(/#.*/, '').trim();
    if (!line) return;
    const colon = line.indexOf(':');
    if (colon < 0) throw new ProjectError('expected "key: value"', n);
    const key = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim();
    const fail = (why: string): never => {
      throw new ProjectError(`${why} in "${line}"`, n);
    };
    const yesNo = () => {
      if (value !== 'yes' && value !== 'no') fail(`${key} must be yes or no`);
      return value === 'yes';
    };

    if (MEDIUMS.includes(key as Medium)) {
      const medium = key as Medium;
      if (!p.mediums.includes(medium)) p.mediums.push(medium);
      for (const m of list(value)) {
        if (!MOMENTS.includes(m as Moment)) {
          fail(`"${m}" is not a moment (${or(MOMENTS)})`);
        }
        const taken = p.moments.get(m as Moment);
        if (taken) fail(`"${m}" is already filled by ${taken}`);
        p.moments.set(m as Moment, medium);
      }
    } else if (key === 'treatment') {
      const [kind, ...colours] = value.split(/\s+/);
      if (!TREATMENTS.includes(kind as Treatment)) {
        fail(`"${kind}" is not a treatment (${or(TREATMENTS)})`);
      }
      if (kind === 'duotone' && ![0, 2].includes(colours.length)) {
        fail('duotone takes no colours or two (dark, then light)');
      }
      if (kind === 'tinted' && colours.length > 1) {
        fail('tinted takes at most one colour');
      }
      if ((kind === 'natural' || kind === 'mono') && colours.length) {
        fail(`${kind} takes no colour`);
      }
      p.treatment = kind as Treatment;
      p.treatmentColours = colours;
      p.treatmentLine = n;
    } else if (key === 'abstract pattern') {
      if (!PATTERNS.includes(value as Pattern)) {
        fail(`"${value}" is not a pattern (${or(PATTERNS)})`);
      }
      p.pattern = value as Pattern;
      patternLine = n;
    } else if (key === 'grain') p.grain = yesNo();
    else if (key === 'blur preview') p.blurPreview = yesNo();
    else if (key === 'reference') p.references.push(value);
    else if (key === 'avoid') p.avoid.push(value);
    else if (/^(photography|illustration) /.test(key)) {
      const [medium, trait] = key.split(/\s+/, 2) as [
        'photography' | 'illustration',
        string,
      ];
      const spec = TRAITS[medium][trait];
      if (!spec) {
        fail(`"${trait}" is not a ${medium} trait ` +
          `(${or(Object.keys(TRAITS[medium]))})`);
      }
      const words = list(value);
      if (!spec.many && words.length !== 1) fail(`${trait} takes one word`);
      for (const w of words) {
        if (!spec.words.includes(w)) {
          fail(`"${w}" is not a ${trait} word (${or(spec.words)})`);
        }
      }
      p.traits[medium][trait] = words;
      traitLines.push([medium, n]);
    } else fail(`unknown key "${key}"`);
  });

  if (p.treatment !== 'natural' && !p.mediums.includes('photography')) {
    throw new ProjectError(
      'treatment only applies to Brand photography: add a ' +
        '"photography:" line or leave treatment out',
      p.treatmentLine,
    );
  }
  if (patternLine && !p.mediums.includes('abstract')) {
    throw new ProjectError(
      'abstract pattern needs an "abstract:" line',
      patternLine,
    );
  }
  for (const [medium, n] of traitLines) {
    if (!p.mediums.includes(medium as Medium)) {
      throw new ProjectError(
        `${medium} traits need a "${medium}:" line`,
        n,
      );
    }
  }
  return p;
}

/** Every <name>_imagery file in a folder. */
export function projectFiles(dir: URL): { name: string; path: URL }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('_imagery'))
    .sort()
    .map((f) => ({ name: f.replace(/_imagery$/, ''), path: new URL(f, dir) }));
}
