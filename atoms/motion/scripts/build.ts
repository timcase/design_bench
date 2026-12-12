// Builds site/stylesheets/motion/tokens.css in every example project, or only
// the examples named as arguments.
//
//   npm run build
//   npm run build -- corpo

import {
  type ProjectDirs, REPO_ROOT, exampleProjects, readConfig,
} from '../../../core/src/project.ts';
import { buildProject } from '../src/build.ts';
import { tokens } from '../src/motion.ts';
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
    const p = parseProject(dir.name, readConfig(dir.configDir, 'motion'));
    buildProject(p, dir);
    const t = tokens(p.motion);
    console.log(`\n${p.name}`);
    console.log(`  motion: ${p.motion}`);
    console.log(
      `  durations: fast ${t.fast.enter}ms, mid ${t.mid.enter}ms, ` +
        `slow ${t.slow.enter}ms; movement settles in ` +
        `${t.mid.move}ms / ${t.slow.move}ms`,
    );
  } catch (e) {
    failed = true;
    console.error(`\n${dir.name}: ${(e as Error).message}`);
  }
}
if (failed) process.exit(1);
