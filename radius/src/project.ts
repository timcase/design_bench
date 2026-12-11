// Reads a config/radius.yaml file. See radius_decisions.md for what
// each choice means.

import { parse } from 'yaml';
import { ROUNDNESS, type Roundness } from './radius.ts';

export interface Project {
  name: string;
  roundness: Roundness;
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
const REMOVED = ['sizing'];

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

export function parseProject(name: string, text: string): Project {
  const f = readFields(text, ['roundness']);

  let roundness: Roundness = 'medium';
  if (f.roundness !== undefined) {
    const v = word('roundness', f.roundness);
    if (!(v in ROUNDNESS)) {
      throw new ProjectError(
        'must be none, small, medium, large or full',
        'roundness',
      );
    }
    roundness = v as Roundness;
  }
  return { name, roundness };
}
