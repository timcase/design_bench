// Builds one project: reads its borders project's outline width and
// writes dist/<name>/tokens.css. The width is worked out with the
// borders tool's own code, so hard shadows and lines can't disagree.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { widths } from '../../borders/src/borders.ts';
import { parseProject as parseBorders } from '../../borders/src/project.ts';
import { tokensCss } from './css.ts';
import type { Project } from './project.ts';

export interface BuildOptions {
  distDir: URL;
  bordersDir: URL;
}

/** The project's outline width in px, from its borders project. */
export function projectOutline(project: Project, opts: BuildOptions) {
  const file = `projects/${project.name}.yaml`;
  let text: string;
  try {
    text = readFileSync(new URL(file, opts.bordersDir), 'utf8');
  } catch {
    throw new Error(`no borders project ${project.name} (no ${file} file)`);
  }
  const borders = parseBorders(project.name, text);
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

export function buildProject(project: Project, opts: BuildOptions) {
  const { lines, outline } = projectOutline(project, opts);
  const dir = new URL(`${project.name}/`, opts.distDir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('tokens.css', dir), tokensCss(project, outline));
  return { lines, outline, warnings: warnings(project, lines) };
}
