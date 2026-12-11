// Checks that bring a project from before "site/ is the source" up to
// date. Shared by scaffold (hence build) and dev.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ProjectDirs } from '../../core/src/project.ts';

const IGNORE = 'site/stylesheets/';
const DIST_LINK = /\b(?:href|src)\s*=\s*["']?\/dist\//i;
const SYSTEM_LINK = /\b(?:href|src)\s*=\s*["']?\/system\//i;

/** Every .html file under dir, skipping site/stylesheets/. */
function htmlFiles(dir: string, skip: string): string[] {
  const found: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (p === skip) continue;
    if (e.isDirectory()) found.push(...htmlFiles(p, skip));
    else if (e.name.endsWith('.html')) found.push(p);
  }
  return found.sort();
}

/** Appends site/stylesheets/ to an existing .gitignore that lacks it;
 * returns the note to print, if it did. */
function ignoreStylesheets(root: string): string[] {
  const file = path.join(root, '.gitignore');
  if (!fs.existsSync(file)) return [];
  const have = fs.readFileSync(file, 'utf8');
  const lines = have.split('\n').map((l) => l.trim());
  if (lines.includes(IGNORE) || lines.includes('/' + IGNORE)) return [];
  const sep = have === '' || have.endsWith('\n') ? '' : '\n';
  fs.writeFileSync(file, have + sep + IGNORE + '\n');
  return [`added ${IGNORE} to .gitignore`];
}

/** Warnings for pages that still link /dist/ (where the stylesheets
 * used to be) or the root-relative /system/ (which breaks at a
 * sub-path), naming each file. Links inside comments don't count. */
function oldLinks(dirs: ProjectDirs): string[] {
  const root = fileURLToPath(dirs.root);
  const site = fileURLToPath(dirs.siteDir).replace(/\/$/, '');
  if (!fs.existsSync(site)) return [];
  const skip = fileURLToPath(dirs.stylesheetsDir).replace(/\/$/, '');
  const files = htmlFiles(site, skip).map((f) => ({
    name: path.relative(root, f),
    html: fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, ''),
  }));
  return [
    ...files.filter((f) => DIST_LINK.test(f.html))
      .map((f) => `${f.name} links /dist/; the stylesheets now live `
        + 'in site/stylesheets/, so link stylesheets/system.css'),
    ...files.filter((f) => SYSTEM_LINK.test(f.html))
      .map((f) => `${f.name} links /system/; link system/ so it `
        + 'works from any path'),
  ];
}

/** Upgrades what it safely can (the .gitignore line) and returns the
 * lines to show the user: what it did, and what they must fix. */
export function checkProject(dirs: ProjectDirs): string[] {
  return [
    ...ignoreStylesheets(fileURLToPath(dirs.root)),
    ...oldLinks(dirs),
  ];
}
