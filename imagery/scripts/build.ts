// Builds dist/<name>/ for every projects/<name>.yaml file, or only the names
// given as arguments.
//
//   npm run build
//   npm run build -- corpo

import { readFileSync } from 'node:fs';
import { buildProject } from '../src/build.ts';
import { parseProject, projectFiles } from '../src/project.ts';

const ROOT = new URL('../', import.meta.url);
const opts = {
  distDir: new URL('dist/', ROOT),
  paletteDir: new URL('../color_palettes/', ROOT),
  bordersDir: new URL('../borders/', ROOT),
  elevationDir: new URL('../elevation/', ROOT),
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
    const b = buildProject(p, opts);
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
    console.error(`\n${file.name}: ${(e as Error).message}`);
  }
}
if (failed) process.exit(1);
