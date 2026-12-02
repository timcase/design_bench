// Builds one project: writes dist/<name>/tokens.css. Motion reads
// nothing from the other tools.

import { mkdirSync, writeFileSync } from 'node:fs';
import { tokensCss } from './css.ts';
import type { Project } from './project.ts';

export interface BuildOptions {
  distDir: URL;
}

export function buildProject(project: Project, opts: BuildOptions) {
  const dir = new URL(`${project.name}/`, opts.distDir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('tokens.css', dir), tokensCss(project));
}
