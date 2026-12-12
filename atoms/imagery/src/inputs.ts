// Settings imagery takes from other tools, read with their own code so
// the two can't disagree.

import { readConfig } from '../../../core/src/project.ts';
import { widths } from '../../borders/src/borders.ts';
import { parseProject as parseBorders } from '../../borders/src/project.ts';
import {
  parseProject as parseElevation,
} from '../../elevation/src/project.ts';

// The parsers take the project's name, but only to label errors; it is
// the folder's name, the second-to-last part of the config folder's URL.
const nameOf = (configDir: URL) =>
  decodeURIComponent(
    new URL('..', configDir).pathname.split('/').filter(Boolean).at(-1)!,
  );

/** The project's lines: choice and outline width in px. */
export function readLines(configDir: URL) {
  const b = parseBorders(
    nameOf(configDir),
    readConfig(configDir, 'borders'),
  );
  return { lines: b.lines as string, outline: widths(b.lines).outline };
}

/** The project's depth: choice. */
export function readDepth(configDir: URL): string {
  return parseElevation(
    nameOf(configDir),
    readConfig(configDir, 'elevation'),
  ).depth;
}
