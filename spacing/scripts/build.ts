// Builds dist/<name>/tokens.css for every projects/<name>.yaml file, or only
// the names given as arguments.
//
//   npm run build
//   npm run build -- corpo

import { readFileSync } from 'node:fs';
import { buildProject } from '../src/build.ts';
import { parseProject, projectFiles } from '../src/project.ts';
import { fmt } from '../src/scale.ts';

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

const px = (n: number) => n.toFixed(1).padStart(6);
for (const file of chosen) {
  try {
    const p = parseProject(file.name, readFileSync(file.path, 'utf8'));
    const { scale, notes } = buildProject(p, opts);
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
    console.error(`\n${file.name}: ${(e as Error).message}`);
  }
}
if (failed) process.exit(1);
