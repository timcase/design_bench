// Builds one project: writes site/stylesheets/layout/layout.css and tokens.css.

import { writeFileSync } from 'node:fs';
import { type ProjectDirs, toolOut } from '../../../core/src/project.ts';
import { layoutCss, tokensCss } from './css.ts';
import type { Project } from './project.ts';

export function buildProject(project: Project, dirs: ProjectDirs): void {
  const out = toolOut(dirs, 'layout');
  writeFileSync(new URL('layout.css', out), layoutCss());
  writeFileSync(new URL('tokens.css', out), tokensCss(project));
}
