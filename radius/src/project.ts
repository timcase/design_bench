// Reads a <project>_radius file. See radius_decisions.md for what
// each choice means.

import { readdirSync } from 'node:fs';
import { ROUNDNESS, type Roundness } from './radius.ts';

export interface Project {
  name: string;
  /** The sizing project whose control height the radii follow. */
  sizing: string;
  roundness: Roundness;
}

export class ProjectError extends Error {
  line: number;
  constructor(message: string, line: number) {
    super(`line ${line}: ${message}`);
    this.line = line;
  }
}

export function parseProject(name: string, text: string): Project {
  let sizing: string | undefined;
  let roundness: Roundness = 'medium';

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

    if (key === 'sizing') {
      if (!value) fail('missing project name');
      sizing = value;
    } else if (key === 'roundness') {
      if (!(value in ROUNDNESS)) {
        fail('roundness must be none, small, medium, large or full');
      }
      roundness = value as Roundness;
    } else fail(`unknown key "${key}"`);
  });

  if (sizing === undefined) {
    throw new ProjectError('missing "sizing: <project>"', 1);
  }
  return { name, sizing, roundness };
}

/** Every <name>_radius file in a folder. */
export function projectFiles(dir: URL): { name: string; path: URL }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('_radius'))
    .sort()
    .map((f) => ({
      name: f.replace(/_radius$/, ''),
      path: new URL(f, dir),
    }));
}
