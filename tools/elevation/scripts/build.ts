// Builds site/stylesheets/elevation/tokens.css in every example project, or
// only the examples named as arguments.
//
//   npm run build
//   npm run build -- corpo

import {
  type ProjectDirs, REPO_ROOT, exampleProjects, readConfig,
} from '../../../core/src/project.ts';
import { buildProject } from '../src/build.ts';
import { hardOffsets } from '../src/elevation.ts';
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
    const p = parseProject(dir.name, readConfig(dir.configDir, 'elevation'));
    const built = buildProject(p, dir);
    console.log(`\n${p.name}`);
    console.log(`  depth: ${p.depth}`);
    if (p.depth === 'hard') {
      const o = hardOffsets(built.outline);
      console.log(`  hard-shadows: ${p.hardShadows}`);
      console.log(
        `  offsets from ${built.outline}px lines: resting ${o.resting}px, ` +
          `raised/floating ${o.raised}px, overlay ${o.overlay}px`,
      );
    }
    for (const w of built.warnings) console.warn(`  warning: ${w}`);
  } catch (e) {
    failed = true;
    console.error(`\n${dir.name}: ${(e as Error).message}`);
  }
}
if (failed) process.exit(1);
