// Settings imagery takes from other tools, read with their own code so
// the two can't disagree.

import { readFileSync } from 'node:fs';
import { widths } from '../../borders/src/borders.ts';
import { parseProject as parseBorders } from '../../borders/src/project.ts';
import {
  parseProject as parseElevation,
} from '../../elevation/src/project.ts';

function read(dir: URL, name: string, tool: string): string {
  const file = `projects/${name}.yaml`;
  try {
    return readFileSync(new URL(file, dir), 'utf8');
  } catch {
    throw new Error(`no ${tool} project ${name} (no ${file} file)`);
  }
}

/** The project's lines: choice and outline width in px. */
export function readLines(name: string, bordersDir: URL) {
  const b = parseBorders(name, read(bordersDir, name, 'borders'));
  return { lines: b.lines as string, outline: widths(b.lines).outline };
}

/** The project's depth: choice. */
export function readDepth(name: string, elevationDir: URL): string {
  return parseElevation(name, read(elevationDir, name, 'elevation')).depth;
}
