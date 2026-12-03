// Builds dist/<name>/tokens.css for every projects/<name>.yaml file, or only
// the names given as arguments.
//
//   npm run build
//   npm run build -- corpo

import { readFileSync } from 'node:fs';
import { buildProject } from '../src/build.ts';
import { parseProject, projectFiles } from '../src/project.ts';
import { fmt } from '../src/sizes.ts';

const ROOT = new URL('../', import.meta.url);
const opts = {
  distDir: new URL('dist/', ROOT),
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

for (const file of chosen) {
  try {
    const p = parseProject(file.name, readFileSync(file.path, 'utf8'));
    const { control } = buildProject(p, opts);
    console.log(`\n${p.name}`);
    console.log(`  target: ${p.target.name} (${fmt(p.target.px)}px)`);
    console.log(
      `  control height: ${fmt(control.mobile)}px at 360px, ` +
        `${fmt(control.desktop)}px at 1240px (at density 1)`,
    );
    console.log(`  page: ${p.page.name} (${p.page.css})`);
  } catch (e) {
    failed = true;
    console.error(`\n${file.name}: ${(e as Error).message}`);
  }
}
if (failed) process.exit(1);
