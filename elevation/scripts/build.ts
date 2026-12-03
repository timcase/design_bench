// Builds dist/<name>/tokens.css for every projects/<name>.yaml file, or
// only the names given as arguments.
//
//   npm run build
//   npm run build -- corpo

import { readFileSync } from 'node:fs';
import { buildProject } from '../src/build.ts';
import { hardOffsets } from '../src/elevation.ts';
import { parseProject, projectFiles } from '../src/project.ts';

const ROOT = new URL('../', import.meta.url);
const opts = {
  distDir: new URL('dist/', ROOT),
  bordersDir: new URL('../borders/', ROOT),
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
    const built = buildProject(p, opts);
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
    console.error(`\n${file.name}: ${(e as Error).message}`);
  }
}
if (failed) process.exit(1);
