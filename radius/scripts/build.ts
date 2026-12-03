// Builds dist/<name>/tokens.css for every projects/<name>.yaml file, or only
// the names given as arguments.
//
//   npm run build
//   npm run build -- corpo

import { readFileSync } from 'node:fs';
import { buildProject } from '../src/build.ts';
import { parseProject, projectFiles } from '../src/project.ts';
import { ROLES, ROUNDNESS, radiusPx } from '../src/radius.ts';

const ROOT = new URL('../', import.meta.url);
const opts = {
  distDir: new URL('dist/', ROOT),
  sizingDir: new URL('../sizing/', ROOT),
  typographyDir: new URL('../typography/', ROOT),
};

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

const show = (v: number | 'pill') => (v === 'pill' ? 'pill' : `${v}px`);

for (const file of chosen) {
  try {
    const p = parseProject(file.name, readFileSync(file.path, 'utf8'));
    const { height } = buildProject(p, opts);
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
    console.error(`\n${file.name}: ${(e as Error).message}`);
  }
}
if (failed) process.exit(1);
