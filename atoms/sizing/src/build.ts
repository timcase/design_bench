// Builds one project: reads its typography body size, works out the
// sizes and writes site/stylesheets/sizing/tokens.css.

import { writeFileSync } from 'node:fs';
import {
  type ProjectDirs, readConfig, toolOut,
} from '../../../core/src/project.ts';
import { tokensCss } from './css.ts';
import { parseTypeScale, type Project } from './project.ts';
import { controlHeight, type Size } from './sizes.ts';

export function buildProject(
  project: Project,
  dirs: ProjectDirs,
): { control: Size } {
  const body = parseTypeScale(readConfig(dirs.configDir, 'typography'));
  const out = toolOut(dirs, 'sizing');
  writeFileSync(new URL('tokens.css', out), tokensCss(project, body));
  return { control: controlHeight(project.target.px, body) };
}
