// Builds one project: reads its sizing config's control height and
// writes site/stylesheets/radius/tokens.css. The control height is worked
// out with the sizing tool's own code, so the two can't disagree.

import { writeFileSync } from 'node:fs';
import {
  type ProjectDirs, readConfig, toolOut,
} from '../../../core/src/project.ts';
import {
  parseProject as parseSizing,
  parseTypeScale,
} from '../../sizing/src/project.ts';
import { controlHeight } from '../../sizing/src/sizes.ts';
import { type ControlHeight, tokensCss } from './css.ts';
import type { Project } from './project.ts';

/** The project's control height at density 1, in px. */
export function projectControlHeight(dirs: ProjectDirs): ControlHeight {
  const sizing = parseSizing(
    dirs.name,
    readConfig(dirs.configDir, 'sizing'),
  );
  const body = parseTypeScale(readConfig(dirs.configDir, 'typography'));
  const { mobile, desktop } = controlHeight(sizing.target.px, body);
  return { mobile, desktop };
}

export function buildProject(
  project: Project,
  dirs: ProjectDirs,
): { height: ControlHeight } {
  const height = projectControlHeight(dirs);
  const out = toolOut(dirs, 'radius');
  writeFileSync(new URL('tokens.css', out), tokensCss(project, height));
  return { height };
}
