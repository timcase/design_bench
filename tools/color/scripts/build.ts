// Builds site/stylesheets/color/ and .preview/color/ in every example project,
// or only the examples named as arguments. Also writes color/dist/index.html,
// linking each example's swatch page.
//
//   npm run build
//   npm run build -- corpo
//   STATUS_MINIMUMS=off npm run build

import { mkdirSync, writeFileSync } from 'node:fs';
import {
  type ProjectDirs, REPO_ROOT, exampleProjects, readConfig,
} from '../../../core/src/project.ts';
import { parsePalette, type Palette } from '../src/brand.ts';
import { buildColor } from '../src/build.ts';

/** STATUS_MINIMUMS=off builds without the per-role minimum saturation. */
const options = { minimums: process.env.STATUS_MINIMUMS !== 'off' };
if (!options.minimums) console.log('status minimums: off');

let dirs: ProjectDirs[];
try {
  dirs = exampleProjects(REPO_ROOT, process.argv.slice(2));
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}

let failed = false;
for (const dir of dirs) {
  try {
    const { warnings, notes } = buildColor(dir, options);
    for (const w of warnings) console.warn(w);
    for (const n of notes) console.log(n);
  } catch (e) {
    failed = true;
    console.error(`\n${dir.name}: ${(e as Error).message}`);
  }
}
writeIndex(
  exampleProjects(REPO_ROOT, []).map((d) => ({
    name: d.name,
    palette: parsePalette(readConfig(d.configDir, 'color')),
  })),
);
if (failed) process.exit(1);

/** color/dist/index.html: every example with a link to its swatches. */
function writeIndex(all: { name: string; palette: Palette }[]) {
  const rows = all
    .map(
      ({ name, palette }) =>
        `<a href="../../../examples/${name}/.preview/color/swatches.html">
      <h2>${name}</h2><div>${palette.colors
        .map((c) => `<span style="background:${c.hex}"></span>`)
        .join('')}</div><small>white ${palette.range.white} · black
        ${palette.range.black} · 4.5:1 at ${palette.range.aaDistance}
        steps apart</small></a>`,
    )
    .join('');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Palettes</title><style>
  body { font: 14px system-ui, sans-serif; margin: 32px; }
  a { display: block; color: inherit; text-decoration: none;
    padding: 12px 16px; border-radius: 8px; max-width: 480px; }
  a:hover { background: #f2f2f2; }
  h2 { margin: 0 0 8px; font-size: 16px; }
  span { display: inline-block; width: 56px; height: 32px;
    border-radius: 4px; margin-right: 6px; }
  small { display: block; margin-top: 6px; color: #666; }
</style></head><body><h1>Palettes</h1>${rows}</body></html>
`;
  const dist = new URL('../dist/', import.meta.url);
  mkdirSync(dist, { recursive: true });
  writeFileSync(new URL('index.html', dist), html);
}
