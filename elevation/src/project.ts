// Reads a projects/<name>.yaml file. See elevation_decisions.md for
// what each choice means.

import { readdirSync } from 'node:fs';
import { parse } from 'yaml';
import {
  DEPTHS,
  type Depth,
  HARD_SHADOWS,
  type HardShadows,
} from './elevation.ts';

export interface Project {
  name: string;
  depth: Depth;
  hardShadows: HardShadows;
}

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

export function parseProject(name: string, text: string): Project {
  const f = readFields(text, ['depth', 'hard-shadows']);
  let depth: Depth = 'outlined';
  let hardShadows: HardShadows = 'down';
  if (f.depth !== undefined) {
    const v = word('depth', f.depth);
    if (!DEPTHS.includes(v as Depth)) {
      throw new ProjectError('must be outlined, filled, soft or hard', 'depth');
    }
    depth = v as Depth;
  }
  if (f['hard-shadows'] !== undefined) {
    const v = word('hard-shadows', f['hard-shadows']);
    if (!HARD_SHADOWS.includes(v as HardShadows)) {
      throw new ProjectError('must be down or diagonal', 'hard-shadows');
    }
    if (depth !== 'hard') {
      throw new ProjectError('only applies with "depth: hard"', 'hard-shadows');
    }
    hardShadows = v as HardShadows;
  }
  return { name, depth, hardShadows };
}
