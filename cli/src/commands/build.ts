import fs from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { type ProjectDirs, projectDirs } from '../../../core/src/project.ts';
import { writeSystemPage } from '../deploy-system.ts';
import { scaffold } from './scaffold.ts';

/** design-bench build [dir]: scaffolds, then replaces dist/ with a
 * copy of site/ plus the system page. Returns the process exit code. */
export async function build(args: string[]): Promise<number> {
  const dir = path.resolve(args[0] ?? '.');
  const dirs = projectDirs(pathToFileURL(dir + '/'));
  const site = fileURLToPath(dirs.siteDir);
  const dist = fileURLToPath(dirs.distDir);
  if (!fs.existsSync(path.join(site, 'index.html'))) {
    console.error('no site/index.html to build');
    return 1;
  }
  if (await scaffold(args) !== 0) {
    console.error('build stopped: scaffold failed; dist/ not changed');
    return 1;
  }
  try {
    if (fs.existsSync(path.join(site, 'system'))) {
      console.warn('site/system/ is replaced in dist/ by the system '
        + 'page; rename it to keep it');
    }
    replaceDist(dirs, site, dist);
  } catch (e) {
    console.error(`build failed: ${(e as Error).message}; `
      + 'dist/ not changed');
    return 1;
  }
  console.log('copied site/ to dist/');
  return 0;
}

/** Copies site to a sibling of dist, then swaps it in. On any failure
 * the temp copy is removed and dist is as it was. */
function replaceDist(dirs: ProjectDirs, site: string, dist: string): void {
  const base = dist.replace(/\/$/, '');
  const stamp = `${process.pid}-${Date.now()}`;
  const fresh = `${base}.tmp-${stamp}`;
  const old = `${base}.old-${stamp}`;
  let moved = false;
  try {
    fs.cpSync(site, fresh, { recursive: true });
    writeSystemPage(dirs, fresh);
    if (fs.existsSync(base)) {
      fs.renameSync(base, old);
      moved = true;
    }
    fs.renameSync(fresh, base);
  } catch (e) {
    if (moved) fs.renameSync(old, base);
    throw e;
  } finally {
    fs.rmSync(fresh, { recursive: true, force: true });
  }
  fs.rmSync(old, { recursive: true, force: true });
}
