// Builds site/stylesheets/imagery/ in every example project, or only the
// examples named as arguments.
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
    const p = parseProject(dir.name, readConfig(dir.configDir, 'imagery'));
    const b = buildProject(p, dir);
    console.log(`\n${p.name}`);
    for (const m of p.mediums) {
      const placements = [...p.placements].filter(([, v]) => v === m);
      console.log(`  ${m}: ${placements.map(([k]) => k).join(', ')}`);
    }
    if (!p.mediums.length) console.log('  no Brand imagery');
    const colours = b.tint ?? (b.duotone && Object.values(b.duotone));
    console.log(
      `  treatment: ${p.treatment}` +
        (colours ? ` (${[colours].flat().join(', ')})` : ''),
    );
    if (p.mediums.includes('abstract')) {
      console.log(`  abstract pattern: ${p.pattern}`);
    }
    console.log(`  edge: ${b.edge} (lines: ${b.lines}, depth: ${b.depth})`);
    console.log(`  scrim under text: ${b.scrim}% black`);
    for (const w of b.warnings) console.warn(`  warning: ${w}`);
  } catch (e) {
    failed = true;
    console.error(`\n${dir.name}: ${(e as Error).message}`);
  }
}
if (failed) process.exit(1);
