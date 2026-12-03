// Builds one project: reads its typography body size, works out the
// sizes and writes dist/<name>/tokens.css.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tokensCss } from './css.ts';
import { parseTypeScale, type Project } from './project.ts';
import { controlHeight, type Size } from './sizes.ts';

export interface BuildOptions {
  distDir: URL;
  typographyDir: URL;
}

export function buildProject(
  project: Project,
  opts: BuildOptions,
): { control: Size } {
  const name = `projects/${project.typography}.yaml`;
  let text: string;
  try {
    text = readFileSync(new URL(name, opts.typographyDir), 'utf8');
  } catch {
    throw new Error(
      `no typography project ${project.typography} (no ${name} file)`,
    );
  }
  const body = parseTypeScale(text);

  const dir = new URL(`${project.name}/`, opts.distDir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('tokens.css', dir), tokensCss(project, body));
  return { control: controlHeight(project.target.px, body) };
}
