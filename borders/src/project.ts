// Reads a <project>_borders file. See borders_decisions.md for what
// each choice means.

import { readdirSync } from 'node:fs';
import { LINES, type Lines } from './borders.ts';

export interface Project {
  name: string;
  lines: Lines;
}

export class ProjectError extends Error {
  line: number;
  constructor(message: string, line: number) {
    super(`line ${line}: ${message}`);
    this.line = line;
  }
}

export function parseProject(name: string, text: string): Project {
  let lines: Lines = 'thin';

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

    if (key === 'lines') {
      if (!(value in LINES)) fail('lines must be thin, bold or heavy');
      lines = value as Lines;
    } else fail(`unknown key "${key}"`);
  });

  return { name, lines };
}

/** Every <name>_borders file in a folder. */
export function projectFiles(dir: URL): { name: string; path: URL }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('_borders'))
    .sort()
    .map((f) => ({
      name: f.replace(/_borders$/, ''),
      path: new URL(f, dir),
    }));
}
