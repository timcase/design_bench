// Reads a projects/<name>.yaml file. See imagery_decisions.md for what
// each choice means.

import { readdirSync } from 'node:fs';
import { parse } from 'yaml';
import {
  MEDIUMS,
  type Medium,
  PLACEMENTS,
  type Placement,
  PATTERNS,
  type Pattern,
  TRAITS,
  TREATMENTS,
  type Treatment,
} from './imagery.ts';

export interface Project {
  name: string;
  placements: Map<Placement, Medium>;
  /** The mediums the file uses, in file order. */
  mediums: Medium[];
  treatment: Treatment;
  treatmentColours: string[];
  grain: boolean;
  blurPreview: boolean;
  pattern: Pattern;
  traits: Record<string, Record<string, string[]>>;
  references: string[];
  avoid: string[];
}

/** Where the treatment sits, for errors about its colours. */
export const TREATMENT_PATH = 'photography.treatment';

export class ProjectError extends Error {
  /** Where in the file, as keys from the top; '' for the whole file. */
  path: string;
  constructor(message: string, path: string) {
    super(path ? `${path}: ${message}` : message);
    this.path = path;
  }
}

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

/** Every <name>.yaml file in a folder. */
export function projectFiles(dir: URL): { name: string; path: URL }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.yaml'))
    .sort()
    .map((f) => ({ name: f.slice(0, -'.yaml'.length), path: new URL(f, dir) }));
}

const or = (words: readonly string[]) =>
  `${words.slice(0, -1).join(', ')} or ${words.at(-1)}`;

/** A list of words; one word alone counts as a list of one. */
function words(path: string, v: unknown): string[] {
  const list = Array.isArray(v) ? v : [v];
  return list.map((w) => word(path, w));
}

function yesNo(path: string, v: unknown): boolean {
  if (typeof v === 'boolean') return v;
  const s = word(path, v);
  if (s !== 'yes' && s !== 'no') throw new ProjectError('yes or no', path);
  return s === 'yes';
}

function group(path: string, v: unknown): Record<string, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) {
    throw new ProjectError("expected the medium's settings, indented", path);
  }
  return v as Record<string, unknown>;
}

export function parseProject(name: string, text: string): Project {
  const f = readFields(text, [
    ...MEDIUMS,
    'grain',
    'blur preview',
    'references',
    'avoid',
  ]);
  const p: Project = {
    name,
    placements: new Map(),
    mediums: [],
    treatment: 'natural',
    treatmentColours: [],
    grain: false,
    blurPreview: false,
    pattern: 'grid',
    traits: { photography: {}, illustration: {} },
    references: [],
    avoid: [],
  };

  for (const [key, value] of Object.entries(f)) {
    if (MEDIUMS.includes(key as Medium)) {
      readMedium(p, key as Medium, group(key, value));
    } else if (key === 'grain') p.grain = yesNo(key, value);
    else if (key === 'blur preview') p.blurPreview = yesNo(key, value);
    else if (key === 'references') p.references = words(key, value);
    else if (key === 'avoid') p.avoid = words(key, value);
  }
  return p;
}

/** One medium's settings: its placements, then what only it takes.
 * Every setting is checked, but a medium that fills no placement is
 * unused, so its settings change nothing. */
function readMedium(p: Project, medium: Medium, g: Record<string, unknown>) {
  const placements: Placement[] = [];
  const brief: Record<string, string[]> = {};
  let treatment: { kind: Treatment; colours: string[] } | undefined;
  let pattern: Pattern | undefined;
  const traits = medium === 'abstract' ? {} : TRAITS[medium];
  const own =
    medium === 'photography'
      ? ['treatment']
      : medium === 'abstract'
        ? ['pattern']
        : [];
  const known = ['placements', ...own, ...Object.keys(traits)];

  for (const [key, value] of Object.entries(g)) {
    const path = `${medium}.${key}`;
    if (key === 'moments') {
      throw new ProjectError('renamed to placements', path);
    }
    if (!known.includes(key)) {
      throw new ProjectError(`unknown key; expected ${or(known)}`, path);
    }
    if (value === null) continue;
    if (key === 'placements') {
      for (const m of words(path, value)) {
        if (!PLACEMENTS.includes(m as Placement)) {
          throw new ProjectError(
            `"${m}" is not a placement (${or(PLACEMENTS)})`,
            path,
          );
        }
        const taken = placements.includes(m as Placement)
          ? medium
          : p.placements.get(m as Placement);
        if (taken) {
          throw new ProjectError(`"${m}" is already filled by ${taken}`, path);
        }
        placements.push(m as Placement);
      }
    } else if (key === 'treatment') {
      const [kind, ...colours] = word(path, value).split(/\s+/);
      const fail = (why: string): never => {
        throw new ProjectError(why, path);
      };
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
      treatment = { kind: kind as Treatment, colours };
    } else if (key === 'pattern') {
      const v = word(path, value);
      if (!PATTERNS.includes(v as Pattern)) {
        throw new ProjectError(
          `"${v}" is not a pattern (${or(PATTERNS)})`,
          path,
        );
      }
      pattern = v as Pattern;
    } else {
      const spec = traits[key];
      if (!spec.many && Array.isArray(value)) {
        throw new ProjectError('takes one word', path);
      }
      const list = words(path, value);
      for (const w of list) {
        if (!spec.words.includes(w)) {
          throw new ProjectError(
            `"${w}" is not a ${key} word (${or(spec.words)})`,
            path,
          );
        }
      }
      if (list.length) brief[key] = list;
    }
  }

  if (!placements.length) return;
  p.mediums.push(medium);
  for (const m of placements) p.placements.set(m, medium);
  if (treatment) {
    p.treatment = treatment.kind;
    p.treatmentColours = treatment.colours;
  }
  if (pattern) p.pattern = pattern;
  if (medium !== 'abstract') Object.assign(p.traits[medium], brief);
}
