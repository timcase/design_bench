// Builds one project: reads its sizing project's control height and
// writes dist/<name>/tokens.css. The control height is worked out with
// the sizing tool's own code, so the two can't disagree.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import {
  parseProject as parseSizing,
  parseTypeScale,
} from '../../sizing/src/project.ts';
import { controlHeight } from '../../sizing/src/sizes.ts';
import { type ControlHeight, tokensCss } from './css.ts';
import type { Project } from './project.ts';

export interface BuildOptions {
  distDir: URL;
  sizingDir: URL;
  typographyDir: URL;
}

/** A project file: <project>_<area>, or <project>.yaml for typography. */
function read(dir: URL, project: string, area: string): string {
  const name =
    area === 'typography' ? `${project}.yaml` : `${project}_${area}`;
  try {
    return readFileSync(new URL(name, dir), 'utf8');
  } catch {
    throw new Error(`no ${area} project ${project} (no ${name} file)`);
  }
}

/** The project's control height at density 1, in px. */
export function projectControlHeight(
  project: Project,
  opts: BuildOptions,
): ControlHeight {
  const sizing = parseSizing(
    project.sizing,
    read(opts.sizingDir, project.sizing, 'sizing'),
  );
  const body = parseTypeScale(
    read(opts.typographyDir, sizing.typography, 'typography'),
  );
  const { mobile, desktop } = controlHeight(sizing.target.px, body);
  return { mobile, desktop };
}

export function buildProject(
  project: Project,
  opts: BuildOptions,
): { height: ControlHeight } {
  const height = projectControlHeight(project, opts);
  const dir = new URL(`${project.name}/`, opts.distDir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('tokens.css', dir), tokensCss(project, height));
  return { height };
}
