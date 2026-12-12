// Builds one project: reads its borders config's outline width and
// writes site/stylesheets/elevation/tokens.css. The width is worked out
// with the borders tool's own code, so hard shadows and lines can't disagree.

import { writeFileSync } from 'node:fs';
import {
  type ProjectDirs, readConfig, toolOut,
} from '../../../core/src/project.ts';
import { widths } from '../../borders/src/borders.ts';
import { parseProject as parseBorders } from '../../borders/src/project.ts';
import { tokensCss } from './css.ts';
import type { Project } from './project.ts';

/** The project's outline width in px, from its borders config. */
export function projectOutline(dirs: ProjectDirs) {
  const borders = parseBorders(
    dirs.name,
    readConfig(dirs.configDir, 'borders'),
  );
  return { lines: borders.lines, outline: widths(borders.lines).outline };
}

/** Advice that doesn't stop the build. */
export function warnings(project: Project, lines: string): string[] {
  if (project.depth === 'hard' && lines === 'thin') {
    return [
      'depth: hard with thin lines: a hard shadow on a 1px outline ' +
        'looks like a printing error. Try lines: bold in the borders file.',
    ];
  }
  return [];
}

export function buildProject(project: Project, dirs: ProjectDirs) {
  const { lines, outline } = projectOutline(dirs);
  const out = toolOut(dirs, 'elevation');
  writeFileSync(new URL('tokens.css', out), tokensCss(project, outline));
  return { lines, outline, warnings: warnings(project, lines) };
}
