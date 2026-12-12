// Builds site/stylesheets/sizing/tokens.css in every example project, or only
// the examples named as arguments.
//
//   npm run build
//   npm run build -- corpo

import {
  type ProjectDirs, REPO_ROOT, exampleProjects, readConfig,
} from '../../../core/src/project.ts';
import { buildProject } from '../src/build.ts';
import { parseProject } from '../src/project.ts';
import { fmt } from '../src/sizes.ts';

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
    const p = parseProject(dir.name, readConfig(dir.configDir, 'sizing'));
    const { control } = buildProject(p, dir);
    console.log(`\n${p.name}`);
    console.log(`  target: ${p.target.name} (${fmt(p.target.px)}px)`);
    console.log(
      `  control height: ${fmt(control.mobile)}px at 360px, ` +
        `${fmt(control.desktop)}px at 1240px (at density 1)`,
    );
    console.log(`  page: ${p.page.name} (${p.page.css})`);
  } catch (e) {
    failed = true;
    console.error(`\n${dir.name}: ${(e as Error).message}`);
  }
}
if (failed) process.exit(1);
