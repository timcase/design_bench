// Reads a <project>_icons file. See icons_decisions.md for what each
// choice means.

import { readdirSync } from 'node:fs';
import { FAMILIES } from './families.ts';

export interface Project {
  name: string;
  family: string;
  // The project's own nouns, in the family's names, with the line
  // each came from.
  domain: { name: string; line: number }[];
}

export class ProjectError extends Error {
  line: number;
  constructor(message: string, line: number) {
    super(line ? `line ${line}: ${message}` : message);
    this.line = line;
  }
}

export function parseProject(name: string, text: string): Project {
  let family = '';
  const domain: Project['domain'] = [];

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

    if (key === 'family') {
      if (family) fail('family is already set');
      if (!FAMILIES.some((f) => f.id === value)) {
        fail(`unknown family "${value}"; one of: ` +
          FAMILIES.map((f) => f.id).join(', '));
      }
      family = value;
    } else if (key === 'domain') {
      const names = value.split(',').map((v) => v.trim());
      if (names.some((v) => !/^[a-z0-9-]+$/.test(v))) {
        fail('domain is a list of icon names like "bird, paw-print"');
      }
      for (const v of names) {
        if (domain.some((d) => d.name === v)) fail(`"${v}" is listed twice`);
        domain.push({ name: v, line: n });
      }
    } else fail(`unknown key "${key}"`);
  });

  if (!family) {
    throw new ProjectError('no "family:" line; a project must choose ' +
      'one, like a typeface (see icons_decisions.md)', 0);
  }
  return { name, family, domain };
}

/** Every <name>_icons file in a folder. */
export function projectFiles(dir: URL): { name: string; path: URL }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('_icons'))
    .sort()
    .map((f) => ({ name: f.replace(/_icons$/, ''), path: new URL(f, dir) }));
}
