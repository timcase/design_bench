// Collects every candidate family's icons for the comparison bench
// into bench/icons.json, and prints how much of the concept list each
// family and style covers.
//
//   npm run bench
//
// Open families come from the @iconify-json packages, downloaded once
// into ~/.cache/design-bench/icons/. Font Awesome Pro and the Streamline
// download are read from your own files; set FA_PRO_DIR (the "svgs" folder) or
// STREAMLINE_DIR (the folder of zips) if they move. bench/icons.json
// then holds licensed icons: keep it local.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONCEPTS, FAMILIES, TELL } from '../src/families.ts';
import {
  defaultDirs, isStroked, type Icon, Sources,
} from '../src/sources.ts';

const ROOT = new URL('../', import.meta.url).pathname;
const OUT = join(ROOT, 'bench');
const sources = new Sources(defaultDirs());

const GROUPS: [string, (c: (typeof CONCEPTS)[number]) => boolean][] = [
  ['interface', (c) => c.kind === 'interface'],
  ['corpo', (c) => c.project === 'corpo'],
  ['playground', (c) => c.project === 'playground'],
];

const out = [];
let warned = false;
for (const family of FAMILIES) {
  if (!sources.available(family)) {
    console.warn(`skipping ${family.name}: files not found`);
    warned = true;
    continue;
  }
  const styles = [];
  const icons: Record<string, Record<string, Icon | null>> = {};
  console.log(`\n${family.name}`);
  for (const style of family.styles) {
    const row: Record<string, Icon | null> = {};
    const missing: string[] = [];
    for (const c of CONCEPTS) {
      const name = family.names[c.id];
      row[c.id] = name ? await sources.lookup(family, style, name) : null;
      if (!row[c.id]) missing.push(c.id);
    }
    icons[style.id] = row;
    const count = CONCEPTS.length - missing.length;
    // Interface gaps rule a family out; domain gaps are per project.
    const cover = Object.fromEntries(GROUPS.map(([key, test]) => {
      const all = CONCEPTS.filter(test);
      return [key, [all.filter((c) => row[c.id]).length, all.length]];
    }));
    styles.push({ id: style.id, label: style.label, count, cover,
      stroke: isStroked(Object.values(row)) });
    const gaps = missing.length ? `  missing: ${missing.join(' ')}` : '';
    console.log(`  ${style.label.padEnd(16)} ` + GROUPS.map(([key]) =>
      `${key} ${cover[key].join('/')}`.padEnd(17)).join('') + gaps);
  }
  const { names: _n, styles: _s, source, ...meta } = family;
  out.push({ ...meta, source: source.kind, styles, icons });
}

mkdirSync(OUT, { recursive: true });
const json = JSON.stringify({ concepts: CONCEPTS, tell: TELL,
  families: out });
writeFileSync(join(OUT, 'icons.json'), json);
const kb = Math.round(json.length / 1024);
console.log(`\nwrote bench/icons.json (${kb} KB)`);
if (warned) process.exitCode = 1;
