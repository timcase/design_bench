// Writes the system page into dist/system/ so a deployed site carries
// its own design-system page. Every URL is relative, so dist/ works
// served from any sub-path. Library code comes from design_bench's own
// install, never the project's node_modules.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { REPO_ROOT, type ProjectDirs } from '../../core/src/project.ts';
import { previewPages, systemHtml, type SystemPaths } from './system.ts';

const SYSTEM_DIR = fileURLToPath(new URL('../system/', import.meta.url));
const PAGE_FILES = ['main.js', 'wait.js', 'scroll.js'];

export const DEPLOY_PATHS: SystemPaths = {
  sheets: '../stylesheets/',
  config: 'config/',
  imagery: 'imagery/',
  preview: 'preview/',
  script: 'main.js',
};

const IMPORT_MAP = {
  yaml: './vendor/yaml/index.js',
  culori: './vendor/culori.mjs',
};

/** Writes the system page, its scripts, vendored libraries, config,
 * sample photos and tool previews into <out>/system/. */
export function writeSystemPage(dirs: ProjectDirs, out: string): void {
  const sys = path.join(out, 'system');
  fs.rmSync(sys, { recursive: true, force: true });
  fs.mkdirSync(sys, { recursive: true });
  fs.writeFileSync(path.join(sys, 'index.html'),
    systemHtml(dirs, DEPLOY_PATHS, { importMap: IMPORT_MAP }));
  for (const f of PAGE_FILES) {
    fs.copyFileSync(path.join(SYSTEM_DIR, f), path.join(sys, f));
  }
  vendor(path.join(sys, 'vendor'));
  copyConfig(dirs, path.join(sys, 'config'));
  copyImagery(dirs, path.join(sys, 'imagery'));
  copyPreviews(dirs, path.join(sys, 'preview'));
}

function vendor(dir: string): void {
  const require = createRequire(REPO_ROOT);
  fs.mkdirSync(dir, { recursive: true });
  const yaml = path.dirname(libFile(require, 'yaml', 'package.json'));
  const entry = yamlBrowserEntry(yaml);
  fs.cpSync(path.dirname(entry), path.join(dir, 'yaml'),
    { recursive: true });
  const culori = path.join(path.dirname(
    libFile(require, 'culori', 'package.json')),
  'bundled/culori.min.mjs');
  if (!fs.existsSync(culori)) throw missing('culori');
  fs.copyFileSync(culori, path.join(dir, 'culori.mjs'));
}

function missing(lib: string): Error {
  return new Error(
    `cannot find ${lib}'s browser build in design_bench's node_modules`);
}

function libFile(require: NodeJS.Require, lib: string, file: string)
  : string {
  try {
    return require.resolve(`${lib}/${file}`);
  } catch {
    throw missing(lib);
  }
}

/** yaml's browser entry: exports['.'].default, else browser/index.js.
 * The entry imports its siblings, so its directory is copied whole. */
function yamlBrowserEntry(root: string): string {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const given = pkg.exports?.['.']?.default;
  const entry = path.join(
    root, typeof given === 'string' ? given : 'browser/index.js');
  if (!fs.existsSync(entry)) throw missing('yaml');
  return entry;
}

function copyConfig(dirs: ProjectDirs, to: string): void {
  const from = fileURLToPath(dirs.configDir);
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const f of fs.readdirSync(from)) {
    if (f.endsWith('.yaml')) {
      fs.copyFileSync(path.join(from, f), path.join(to, f));
    }
  }
}

/** Only the -960 webp sizes: that's all the page shows, plus the
 * CREDITS.md that names the photographers. */
function copyImagery(dirs: ProjectDirs, to: string): void {
  const from = fileURLToPath(new URL('imagery/', dirs.root));
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const f of fs.readdirSync(from)) {
    if (f.endsWith('-960.webp') || f === 'CREDITS.md') {
      fs.copyFileSync(path.join(from, f), path.join(to, f));
    }
  }
}

/** Preview pages link ../../site/stylesheets/; in dist/ the sheets sit
 * at dist/stylesheets/, three levels up from system/preview/<tool>/.
 * Previews are copied as flat <tool>/*.html, the only shape tools
 * write today. */
function copyPreviews(dirs: ProjectDirs, to: string): void {
  const from = fileURLToPath(dirs.previewDir);
  for (const page of previewPages(dirs)) {
    const dest = path.join(to, page);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, fs.readFileSync(path.join(from, page), 'utf8')
      .replaceAll('../../site/stylesheets/', '../../../stylesheets/'));
  }
}
