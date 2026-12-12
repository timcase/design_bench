// Builds one project: writes site/stylesheets/borders/tokens.css.

import { writeFileSync } from 'node:fs';
import { type ProjectDirs, toolOut } from '../../../core/src/project.ts';
import { tokensCss } from './css.ts';
import type { Project } from './project.ts';

export function buildProject(project: Project, dirs: ProjectDirs): void {
  const out = toolOut(dirs, 'borders');
  writeFileSync(new URL('tokens.css', out), tokensCss(project));
}
