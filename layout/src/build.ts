// Builds one project: writes dist/<name>/layout.css and tokens.css.

import { mkdirSync, writeFileSync } from 'node:fs';
import { layoutCss, tokensCss } from './css.ts';
import type { Project } from './project.ts';

export function buildProject(project: Project, distDir: URL): void {
  const dir = new URL(`${project.name}/`, distDir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('layout.css', dir), layoutCss());
  writeFileSync(new URL('tokens.css', dir), tokensCss(project));
}
