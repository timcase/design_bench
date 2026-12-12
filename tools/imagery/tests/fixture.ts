// A temp copy of an example project, with its color built and its
// imagery/ folder linked in, so builds never write into examples/.

import {
  cpSync, mkdirSync, mkdtempSync, symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildColor } from '../../color/src/build.ts';
import { type ProjectDirs, projectDirs } from '../../../core/src/project.ts';

const EXAMPLES = new URL('../../../examples/', import.meta.url);

export const exampleConfig = (name: string): URL =>
  new URL(`${name}/config/`, EXAMPLES);

/** An empty project folder with a config/ and nothing else. */
export function emptyProject(name = 'game'): ProjectDirs {
  const root = join(mkdtempSync(join(tmpdir(), 'imagery-')), name);
  mkdirSync(join(root, 'config'), { recursive: true });
  return projectDirs(pathToFileURL(root + '/'));
}

/** A copy of examples/<name>/config with color built from it. */
export function exampleProject(name: string): ProjectDirs {
  const dirs = emptyProject(name);
  cpSync(fileURLToPath(exampleConfig(name)), fileURLToPath(dirs.configDir),
    { recursive: true });
  const images = new URL(`${name}/imagery`, EXAMPLES);
  symlinkSync(fileURLToPath(images), fileURLToPath(dirs.root) + 'imagery');
  buildColor(dirs, { minimums: true });
  return dirs;
}
