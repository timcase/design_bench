// Downloads font families from the Google Fonts repository into
// cache/<slug>/. The only part of the tool that uses the network.
//
//   npm run fetch -- Inter "Space Mono"

import { mkdirSync, writeFileSync } from 'node:fs';
import { faceSlug } from '../src/fonts.ts';

const REPO = 'https://raw.githubusercontent.com/google/fonts/main/';
const LICENSES = ['ofl', 'apache', 'ufl'];
const CACHE = new URL('../cache/', import.meta.url);

async function get(url: string): Promise<Response | null> {
  const res = await fetch(url);
  return res.ok ? res : null;
}

async function fetchFamily(family: string): Promise<void> {
  const folder = family.toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const license of LICENSES) {
    const base = `${REPO}${license}/${folder}/`;
    const meta = await get(`${base}METADATA.pb`);
    if (!meta) continue;
    const text = await meta.text();
    const dir = new URL(`${faceSlug(family)}/`, CACHE);
    mkdirSync(dir, { recursive: true });
    writeFileSync(new URL('METADATA.pb', dir), text);
    const files = [...text.matchAll(/filename: "([^"]+)"/g)].map(
      (m) => m[1],
    );
    for (const file of new Set(files)) {
      const res = await get(base + encodeURIComponent(file));
      if (!res) throw new Error(`could not download ${file}`);
      writeFileSync(new URL(file, dir), Buffer.from(await res.arrayBuffer()));
    }
    const where = `cache/${faceSlug(family)}`;
    console.log(`${family}: ${files.length} files in ${where}`);
    return;
  }
  throw new Error(`"${family}" was not found in the Google Fonts repository`);
}

const families = process.argv.slice(2);
if (families.length === 0) {
  console.error('usage: npm run fetch -- <Family> [<Family> ...]');
  process.exit(1);
}
try {
  for (const f of families) await fetchFamily(f);
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
