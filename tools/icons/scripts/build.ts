// Builds site/stylesheets/icons/ in every example project, or only the examples
// named as arguments.
//
//   npm run build
//   npm run build -- corpo

import {
  type ProjectDirs, REPO_ROOT, exampleProjects, readConfig,
} from '../../../core/src/project.ts';
import { buildProject } from '../src/build.ts';
import { parseProject } from '../src/project.ts';
import { defaultDirs, Sources } from '../src/sources.ts';

const sources = new Sources(defaultDirs());
let failed = false;
let dirs: ProjectDirs[];
try {
  dirs = exampleProjects(REPO_ROOT, process.argv.slice(2));
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}

for (const dir of dirs) {
  try {
    const p = parseProject(dir.name, readConfig(dir.configDir, 'icons'));
    const out = await buildProject(p, dir, sources);
    console.log(`${dir.name}: ${out.family.name}, ${out.style.label} ` +
      `(lines: ${out.lines}), ${out.count} icons` +
      (out.redraw ? ', strokes redrawn' : ''));
    for (const w of out.warnings) console.warn(`  warning: ${w}`);
  } catch (e) {
    failed = true;
    console.error(`${dir.name}: ${(e as Error).message}`);
  }
}
if (failed) process.exitCode = 1;
