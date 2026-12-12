// Also writes typography/dist/index.html linking each example's pages. Builds
// site/stylesheets/typography/ and .preview/typography/ in every example
// project, or only the examples named as arguments. Fonts come from the shared
// cache, and are downloaded into it when missing.
//
//   npm run build
//   npm run build -- corpo

import { mkdirSync, writeFileSync } from 'node:fs';
import {
  type ProjectDirs, REPO_ROOT, cacheDir, exampleProjects, readConfig,
} from '../../../core/src/project.ts';
import { buildProject } from '../src/build.ts';
import { preloadFile, renderIndex } from '../src/pages.ts';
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
    const p = parseProject(dir.name, readConfig(dir.configDir, 'typography'));
    const { system: s, warnings } = await buildProject(p, dir, {
      cacheDir: cacheDir('fonts'),
    });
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
    console.error(`\n${dir.name}: ${(e as Error).message}`);
  }
}
const dist = new URL('../dist/', import.meta.url);
mkdirSync(dist, { recursive: true });
writeFileSync(
  new URL('index.html', dist),
  renderIndex(exampleProjects(REPO_ROOT, []).map((d) => d.name)),
);
if (failed) process.exit(1);
