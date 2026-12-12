// Builds site/stylesheets/radius/tokens.css in every example project, or only
// the examples named as arguments.
//
//   npm run build
//   npm run build -- corpo

import {
  type ProjectDirs, REPO_ROOT, exampleProjects, readConfig,
} from '../../../core/src/project.ts';
import { buildProject } from '../src/build.ts';
import { parseProject } from '../src/project.ts';
import { ROLES, ROUNDNESS, radiusPx } from '../src/radius.ts';

let failed = false;
let dirs: ProjectDirs[];
try {
  dirs = exampleProjects(REPO_ROOT, process.argv.slice(2));
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}

const show = (v: number | 'pill') => (v === 'pill' ? 'pill' : `${v}px`);

for (const dir of dirs) {
  try {
    const p = parseProject(dir.name, readConfig(dir.configDir, 'radius'));
    const { height } = buildProject(p, dir);
    console.log(`\n${p.name}`);
    console.log(`  roundness: ${p.roundness}`);
    for (const [label, h] of [
      ['360px', height.mobile],
      ['1240px', height.desktop],
    ] as const) {
      const radii = ROLES.map(
        (r) => `${r} ${show(radiusPx(ROUNDNESS[p.roundness][r], h))}`,
      );
      console.log(`  at ${label} (${h}px controls): ${radii.join(', ')}`);
    }
  } catch (e) {
    failed = true;
    console.error(`\n${dir.name}: ${(e as Error).message}`);
  }
}
if (failed) process.exit(1);
