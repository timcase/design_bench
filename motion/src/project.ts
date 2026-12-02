// Reads a <project>_motion file. See motion_decisions.md for what
// each choice means.

import { readdirSync } from 'node:fs';
import { MOTIONS, type Motion } from './motion.ts';

export interface Project {
  name: string;
  motion: Motion;
}

export class ProjectError extends Error {
  line: number;
  constructor(message: string, line: number) {
    super(`line ${line}: ${message}`);
    this.line = line;
  }
}

export function parseProject(name: string, text: string): Project {
  let motion: Motion = 'subtle';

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

    if (key === 'motion') {
      if (!MOTIONS.includes(value as Motion)) {
        fail('motion must be subtle or expressive');
      }
      motion = value as Motion;
    } else fail(`unknown key "${key}"`);
  });

  return { name, motion };
}

/** Every <name>_motion file in a folder. */
export function projectFiles(dir: URL): { name: string; path: URL }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('_motion'))
    .sort()
    .map((f) => ({
      name: f.replace(/_motion$/, ''),
      path: new URL(f, dir),
    }));
}
