// Builds dist/<name>/ for every projects/<name>.yaml file, or only the names
// given as arguments.
//
//   npm run build
//   npm run build -- corpo

import { readFileSync } from 'node:fs';
import { buildProject } from '../src/build.ts';
import { parseProject, projectFiles } from '../src/project.ts';
import { defaultDirs, Sources } from '../src/sources.ts';

const ROOT = new URL('../', import.meta.url);
const opts = {
  distDir: new URL('dist/', ROOT),
  bordersDir: new URL('../borders/', ROOT),
  sources: new Sources(defaultDirs(ROOT.pathname)),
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
    const out = await buildProject(p, opts);
    console.log(`${file.name}: ${out.family.name}, ${out.style.label} ` +
      `(lines: ${out.lines}), ${out.count} icons` +
      (out.redraw ? ', strokes redrawn' : ''));
    for (const w of out.warnings) console.warn(`  warning: ${w}`);
  } catch (e) {
    failed = true;
    console.error(`projects/${file.name}.yaml: ${(e as Error).message}`);
  }
}
if (failed) process.exitCode = 1;
