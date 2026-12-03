// Reads a projects/<name>.yaml file. See icons_decisions.md for what
// each choice means.

import { readdirSync } from 'node:fs';
import { isScalar, isSeq, LineCounter, parseDocument } from 'yaml';
import { FAMILIES } from './families.ts';

export interface Project {
  name: string;
  family: string;
  // The project's own nouns, in the family's names, with the line
  // each came from.
  domain: { name: string; line: number }[];
}

export class ProjectError extends Error {
  /** Where in the file, as keys from the top; '' for the whole file. */
  path: string;
  constructor(message: string, path: string) {
    super(path ? `${path}: ${message}` : message);
    this.path = path;
  }
}

const KEYS = ['family', 'domain'];

export function parseProject(name: string, text: string): Project {
  const lines = new LineCounter();
  const doc = parseDocument(text, { lineCounter: lines });
  if (doc.errors.length) throw new ProjectError(doc.errors[0].message, '');
  const fields: unknown = doc.toJS() ?? {};
  if (typeof fields !== 'object' || fields === null || Array.isArray(fields)) {
    throw new ProjectError('expected key: value lines', '');
  }
  for (const key of Object.keys(fields)) {
    if (!KEYS.includes(key)) {
      throw new ProjectError(`unknown key; expected ${KEYS.join(', ')}`, key);
    }
  }

  const family = (fields as { family?: unknown }).family;
  if (family === undefined || family === null) {
    throw new ProjectError('no "family:" line; a project must choose ' +
      'one, like a typeface (see icons_decisions.md)', '');
  }
  if (typeof family !== 'string' || !FAMILIES.some((f) => f.id === family)) {
    throw new ProjectError(`unknown family "${String(family)}"; one of: ` +
      FAMILIES.map((f) => f.id).join(', '), 'family');
  }

  const domain: Project['domain'] = [];
  // Read from the document, not the plain values, to know each line.
  const list = doc.get('domain', true);
  const empty = list === undefined || (isScalar(list) && list.value === null);
  if (!empty && !isSeq(list)) {
    throw new ProjectError('a list of icon names like [bird, paw-print]',
      'domain');
  }
  if (isSeq(list)) {
    for (const item of list.items) {
      const v = isScalar(item) ? item.value : undefined;
      const at = isScalar(item) && item.range
        ? lines.linePos(item.range[0]).line : 0;
      if (typeof v !== 'string' || !/^[a-z0-9-]+$/.test(v)) {
        throw new ProjectError(
          `a list of icon names like [bird, paw-print] (line ${at})`,
          'domain');
      }
      if (domain.some((d) => d.name === v)) {
        throw new ProjectError(`"${v}" is listed twice (line ${at})`,
          'domain');
      }
      domain.push({ name: v, line: at });
    }
  }
  return { name, family, domain };
}

/** Every <name>.yaml file in a folder. */
export function projectFiles(dir: URL): { name: string; path: URL }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.yaml'))
    .sort()
    .map((f) => ({ name: f.slice(0, -'.yaml'.length), path: new URL(f, dir) }));
}
