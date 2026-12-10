// Builds dist/<name>/layout.css and tokens.css for every
// projects/<name>.yaml file, or only the names given as arguments.
//
//   npm run build
//   npm run build -- corpo

import { readFileSync } from 'node:fs';
import { buildProject } from '../src/build.ts';
import { parseProject, projectFiles } from '../src/project.ts';

const ROOT = new URL('../', import.meta.url);
const distDir = new URL('dist/', ROOT);

const only = process.argv.slice(2);
const all = projectFiles(new URL('projects/', ROOT));
const chosen = all.filter((f) => only.length === 0 || only.includes(f.name));
let failed = false;
for (const name of only) {
  if (!all.some((f) => f.name === name)) {
    failed = true;
    console.error(`no project named ${name} (no projects/${name}.yaml file)`);
  }
}

for (const file of chosen) {
  try {
    const p = parseProject(file.name, readFileSync(file.path, 'utf8'));
    buildProject(p, distDir);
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
    console.error(`\n${file.name}: ${(e as Error).message}`);
  }
}
if (failed) process.exit(1);
