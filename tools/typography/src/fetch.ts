// Downloads a font family from the Google Fonts repository into
// <cache>/<slug>/. The only part of the tool that uses the network.
// Files land in a temporary sibling first and move into place only
// once all of them are there: fonts.ts treats an existing family
// folder as cached, so a half download must never be one.

import {
  mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { faceSlug } from './fonts.ts';

const REPO = 'https://raw.githubusercontent.com/google/fonts/main/';
const LICENSES = ['ofl', 'apache', 'ufl'];

async function get(url: string): Promise<Response | null> {
  const res = await fetch(url);
  return res.ok ? res : null;
}

export async function fetchFamily(
  family: string,
  cacheDir: URL,
): Promise<void> {
  const folder = family.toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const license of LICENSES) {
    const base = `${REPO}${license}/${folder}/`;
    const meta = await get(`${base}METADATA.pb`);
    if (!meta) continue;
    const text = await meta.text();
    const slug = faceSlug(family);
    const cache = fileURLToPath(cacheDir);
    mkdirSync(cache, { recursive: true });
    const part = mkdtempSync(path.join(cache, `.${slug}-`));
    const files = [...text.matchAll(/filename: "([^"]+)"/g)].map(
      (m) => m[1],
    );
    try {
      writeFileSync(path.join(part, 'METADATA.pb'), text);
      for (const file of new Set(files)) {
        const res = await get(base + encodeURIComponent(file));
        if (!res) throw new Error(`could not download ${file}`);
        writeFileSync(path.join(part, file),
          Buffer.from(await res.arrayBuffer()));
      }
      const dir = path.join(cache, slug);
      rmSync(dir, { recursive: true, force: true });
      renameSync(part, dir);
      console.log(`${family}: ${files.length} files in ${dir}/`);
    } finally {
      rmSync(part, { recursive: true, force: true });
    }
    return;
  }
  throw new Error(`"${family}" was not found in the Google Fonts repository`);
}
