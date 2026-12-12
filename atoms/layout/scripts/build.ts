// Builds site/stylesheets/layout/layout.css and tokens.css in every example
// project, or only the examples named as arguments.
//
//   npm run build
//   npm run build -- corpo

import {
  type ProjectDirs, REPO_ROOT, exampleProjects, readConfig,
} from '../../../core/src/project.ts';
import { buildProject } from '../src/build.ts';
import { parseProject } from '../src/project.ts';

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
    const p = parseProject(dir.name, readConfig(dir.configDir, 'layout'));
    buildProject(p, dir);
    console.log(`\n${p.name}`);
    for (const [label, value] of [
      ['sidebar width', p.sidebarWidth],
      ['switcher threshold', p.switcherThreshold],
      ['grid min', p.gridMin],
    ]) {
      console.log(`  ${label}: ${value ?? '(default)'}`);
    }
  } catch (e) {
    failed = true;
    console.error(`\n${dir.name}: ${(e as Error).message}`);
  }
}
if (failed) process.exit(1);
