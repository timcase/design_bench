import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { projectDirs } from '../../../core/src/project.ts';
import { runBuild, writeSystemCss } from '../pipeline.ts';
import { REGISTRY } from '../tools.ts';
import { checkProject } from '../upgrade.ts';

/** design-bench scaffold [dir]: returns the process exit code. */
export async function scaffold(args: string[]): Promise<number> {
  const dir = path.resolve(args[0] ?? '.');
  const dirs = projectDirs(pathToFileURL(dir + '/'));
  for (const l of checkProject(dirs)) console.error(l);
  const r = await runBuild(dirs, REGISTRY);
  for (const { tool, notes } of r.notes) {
    for (const n of notes) console.log(`${tool}: ${n}`);
  }
  writeSystemCss(dirs);
  for (const f of r.failed) {
    console.error(`${f.tool}: ${f.error.message}`);
  }
  for (const s of r.skipped) {
    console.error(`${s}: skipped, a tool it reads failed`);
  }
  console.log(`scaffolded ${r.built.length} of ${REGISTRY.length} tools ` +
    `in ${dirs.name}; ${r.changed.length} files changed`);
  return r.failed.length ? 1 : 0;
}
