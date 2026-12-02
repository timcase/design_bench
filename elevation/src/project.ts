// Reads a <project>_elevation file. See elevation_decisions.md for what
// each choice means.

import { readdirSync } from 'node:fs';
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
  line: number;
  constructor(message: string, line: number) {
    super(`line ${line}: ${message}`);
    this.line = line;
  }
}

export function parseProject(name: string, text: string): Project {
  let depth: Depth = 'outlined';
  let hardShadows: HardShadows = 'down';
  let hardLine = 0;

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

    if (key === 'depth') {
      if (!DEPTHS.includes(value as Depth)) {
        fail('depth must be outlined, filled, soft or hard');
      }
      depth = value as Depth;
    } else if (key === 'hard-shadows') {
      if (!HARD_SHADOWS.includes(value as HardShadows)) {
        fail('hard-shadows must be down or diagonal');
      }
      hardShadows = value as HardShadows;
      hardLine = n;
    } else fail(`unknown key "${key}"`);
  });

  if (hardLine && depth !== 'hard') {
    throw new ProjectError(
      'hard-shadows only applies with "depth: hard"',
      hardLine,
    );
  }
  return { name, depth, hardShadows };
}

/** Every <name>_elevation file in a folder. */
export function projectFiles(dir: URL): { name: string; path: URL }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('_elevation'))
    .sort()
    .map((f) => ({
      name: f.replace(/_elevation$/, ''),
      path: new URL(f, dir),
    }));
}
