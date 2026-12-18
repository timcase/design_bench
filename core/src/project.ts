import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const REPO_ROOT: URL = new URL('../../', import.meta.url);

export const TOOLS = [
  'borders', 'color', 'elevation', 'icons', 'imagery', 'layout',
  'motion', 'radius', 'sizing', 'spacing', 'typography',
] as const;

export type ToolName = typeof TOOLS[number];

export interface ProjectDirs {
  name: string;
  root: URL;
  configDir: URL;
  siteDir: URL;
  stylesheetsDir: URL;
  /** Deploy copy of site/ only; tools never write here. */
  distDir: URL;
  previewDir: URL;
  /** The project's own font files, fonts/<family-slug>/; not deployed. */
  fontsDir: URL;
}

function dirUrl(u: URL): URL {
  return u.href.endsWith('/') ? u : new URL(u.href + '/');
}

export function projectDirs(root: URL): ProjectDirs {
  const r = dirUrl(root);
  const siteDir = new URL('site/', r);
  return {
    name: path.basename(fileURLToPath(r)),
    root: r,
    configDir: new URL('config/', r),
    siteDir,
    stylesheetsDir: new URL('stylesheets/', siteDir),
    distDir: new URL('dist/', r),
    previewDir: new URL('.preview/', r),
    fontsDir: new URL('fonts/', r),
  };
}

export function readConfig(configDir: URL, tool: ToolName): string {
  const file = new URL(`${tool}.yaml`, dirUrl(configDir));
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Error(`no config/${tool}.yaml in ${fileURLToPath(configDir)}`);
    }
    throw e;
  }
}

function ensured(u: URL): URL {
  fs.mkdirSync(fileURLToPath(u), { recursive: true });
  return u;
}

export function toolOut(d: ProjectDirs, tool: ToolName): URL {
  return ensured(new URL(`${tool}/`, d.stylesheetsDir));
}

export function previewOut(d: ProjectDirs, tool: ToolName): URL {
  return ensured(new URL(`${tool}/`, d.previewDir));
}

export function exampleProjects(repo: URL, only: string[]): ProjectDirs[] {
  const examples = new URL('examples/', dirUrl(repo));
  const base = fileURLToPath(examples);
  const names = fs.existsSync(base)
    ? fs.readdirSync(base, { withFileTypes: true })
      .filter((e) => e.isDirectory()
        && fs.existsSync(path.join(base, e.name, 'config')))
      .map((e) => e.name)
      .sort()
    : [];
  for (const n of only) {
    if (!names.includes(n)) throw new Error(`no example named ${n}`);
  }
  const picked = only.length ? names.filter((n) => only.includes(n)) : names;
  return picked.map((n) =>
    projectDirs(pathToFileURL(path.join(base, n) + '/')));
}

export function cacheDir(kind: 'fonts' | 'icons'): URL {
  const home = process.env.XDG_CACHE_HOME
    || path.join(os.homedir(), '.cache');
  return pathToFileURL(path.join(home, 'design-bench', kind) + '/');
}
