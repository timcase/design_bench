// Reads a projects/<name>.yaml file. Every setting is optional; see
// template.yaml and layout_decisions.md.

import { readdirSync } from 'node:fs';
import { parse } from 'yaml';

export interface Project {
  name: string;
  sidebarWidth?: string;
  switcherThreshold?: string;
  gridMin?: string;
}

export class ProjectError extends Error {
  /** Where in the file, as keys from the top; '' for the whole file. */
  path: string;
  constructor(message: string, path: string) {
    super(path ? `${path}: ${message}` : message);
    this.path = path;
  }
}

/** Each setting's key in the file, and its field in Project. */
const KEYS = {
  'sidebar width': 'sidebarWidth',
  'switcher threshold': 'switcherThreshold',
  'grid min': 'gridMin',
} as const;

const LENGTH = /^\d+(\.\d+)?(px|rem|em|ch|vw|vh|svh|%)$/;

/** The file's top-level keys, checked against `known`. An empty key
 * counts as left out. */
function readFields(text: string, known: string[]): Record<string, unknown> {
  let doc: unknown;
  try {
    doc = parse(text) ?? {};
  } catch (e) {
    throw new ProjectError((e as Error).message, '');
  }
  if (typeof doc !== 'object' || doc === null || Array.isArray(doc)) {
    throw new ProjectError('expected key: value lines', '');
  }
  const fields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(doc)) {
    if (!known.includes(key)) {
      throw new ProjectError(`unknown key; expected ${known.join(', ')}`, key);
    }
    if (value !== null) fields[key] = value;
  }
  return fields;
}

/** Every <name>.yaml file in a folder. */
export function projectFiles(dir: URL): { name: string; path: URL }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.yaml'))
    .sort()
    .map((f) => ({ name: f.slice(0, -'.yaml'.length), path: new URL(f, dir) }));
}

export function parseProject(name: string, text: string): Project {
  const f = readFields(text, Object.keys(KEYS));
  const project: Project = { name };
  for (const [key, field] of Object.entries(KEYS)) {
    if (f[key] === undefined) continue;
    const v = String(f[key]).trim();
    if (!LENGTH.test(v)) {
      throw new ProjectError(
        `expected a CSS length such as 16rem, not ${JSON.stringify(f[key])}`,
        key,
      );
    }
    project[field] = v;
  }
  return project;
}
