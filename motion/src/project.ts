// Reads a projects/<name>.yaml file. See motion_decisions.md for what
// each choice means.

import { readdirSync } from 'node:fs';
import { parse } from 'yaml';
import { MOTIONS, type Motion } from './motion.ts';

export interface Project {
  name: string;
  motion: Motion;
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
  const f = readFields(text, ['motion']);
  let motion: Motion = 'subtle';
  if (f.motion !== undefined) {
    const v = word('motion', f.motion);
    if (!MOTIONS.includes(v as Motion)) {
      throw new ProjectError('must be subtle or expressive', 'motion');
    }
    motion = v as Motion;
  }
  return { name, motion };
}
