// Builds one project: writes site/stylesheets/motion/tokens.css. Motion reads
// nothing from the other tools.

import { writeFileSync } from 'node:fs';
import { type ProjectDirs, toolOut } from '../../../core/src/project.ts';
import { tokensCss } from './css.ts';
import type { Project } from './project.ts';

export function buildProject(project: Project, dirs: ProjectDirs): void {
  const out = toolOut(dirs, 'motion');
  writeFileSync(new URL('tokens.css', out), tokensCss(project));
}
