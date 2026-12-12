// Builds site/stylesheets/borders/tokens.css in every example project, or only
// the examples named as arguments.
//
//   npm run build
//   npm run build -- corpo

import {
  type ProjectDirs, REPO_ROOT, exampleProjects, readConfig,
} from '../../../core/src/project.ts';
import { widths } from '../src/borders.ts';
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
    const p = parseProject(dir.name, readConfig(dir.configDir, 'borders'));
    buildProject(p, dir);
    const w = widths(p.lines);
    console.log(`\n${p.name}`);
    console.log(`  lines: ${p.lines}`);
    console.log(
      `  outline ${w.outline}px, emphasis ${w.emphasis}px, ` +
        `divider ${w.divider}px, focus ${w.focus}px ` +
        `(gap ${w.focusOffset}px)`,
    );
  } catch (e) {
    failed = true;
    console.error(`\n${dir.name}: ${(e as Error).message}`);
  }
}
if (failed) process.exit(1);
