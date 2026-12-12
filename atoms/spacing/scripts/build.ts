// Builds site/stylesheets/spacing/tokens.css in every example project, or only
// the examples named as arguments.
//
//   npm run build
//   npm run build -- corpo

import {
  type ProjectDirs, REPO_ROOT, exampleProjects, readConfig,
} from '../../../core/src/project.ts';
import { buildProject } from '../src/build.ts';
import { parseProject } from '../src/project.ts';
import { fmt } from '../src/scale.ts';

let failed = false;
let dirs: ProjectDirs[];
try {
  dirs = exampleProjects(REPO_ROOT, process.argv.slice(2));
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}

const px = (n: number) => n.toFixed(1).padStart(6);

for (const dir of dirs) {
  try {
    const p = parseProject(dir.name, readConfig(dir.configDir, 'spacing'));
    const { scale, notes } = buildProject(p, dir);
    const r = scale.ratio;
    console.log(`\n${p.name}`);
    console.log(
      `  spacing ratio: ${fmt(r.mobile.value)} at 360px, ` +
        `${fmt(r.desktop.value)} at 1240px (${r.desktop.source})`,
    );
    console.log(`  density: ${p.density.name} (${fmt(p.density.value)})`);
    console.log('  step    360px  1240px   (at density 1)');
    for (const s of scale.steps) {
      const name = `--space-${s.name}`.padEnd(12);
      const kind = s.fixed ? '  fixed' : '';
      console.log(`  ${name}${px(s.mobile)}  ${px(s.desktop)}${kind}`);
    }
    for (const n of notes) console.log(`  note: ${n}`);
  } catch (e) {
    failed = true;
    console.error(`\n${dir.name}: ${(e as Error).message}`);
  }
}
if (failed) process.exit(1);
