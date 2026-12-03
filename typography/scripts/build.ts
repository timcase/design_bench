// Builds dist/<name>/ for every projects/<name>.yaml file, or only the
// names given as arguments, and writes dist/index.html.
//
//   npm run build
//   npm run build -- corpo

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildProject } from '../src/build.ts';
import { preloadFile, renderIndex } from '../src/pages.ts';
import { parseProject, projectFiles } from '../src/project.ts';

const ROOT = new URL('../', import.meta.url);
const opts = {
  cacheDir: new URL('cache/', ROOT),
  distDir: new URL('dist/', ROOT),
  paletteDir: new URL('../color_palettes/dist/', ROOT),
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
    const { system: s, warnings } = await buildProject(p, opts);
    console.log(`\n${p.name}`);
    console.log(
      `  smallest text: ${s.smallest.mobile.toFixed(2)}px at 360px, ` +
        `${s.smallest.desktop.toFixed(2)}px at 1240px`,
    );
    for (const f of s.faces) {
      const kind = f.static ? 'static' : 'variable';
      console.log(`  ${f.family}: ${kind}, weights ${f.weights.join(', ')}`);
    }
    for (const w of warnings) console.log(`  note: ${w}`);
    const preload = s.faces
      .filter((f) => f.preload)
      .map((f) => preloadFile(f, s));
    if (preload.length > 0) {
      console.log('  preload:');
      for (const file of preload) {
        console.log(
          `    <link rel="preload" href="fonts/${file}" as="font" ` +
            'type="font/woff2" crossorigin>',
        );
      }
    }
  } catch (e) {
    failed = true;
    console.error(`\n${file.name}: ${(e as Error).message}`);
  }
}
mkdirSync(opts.distDir, { recursive: true });
writeFileSync(
  new URL('index.html', opts.distDir),
  renderIndex(all.map((f) => f.name)),
);
if (failed) process.exit(1);
