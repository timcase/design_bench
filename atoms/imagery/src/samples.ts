// Sizes a project's original photos: reads imagery/orig/<name>.jpg and
// writes <name>-<width>.webp and .jpg at 480, 960 and 1600px wide, and
// <name>-preview.jpg (a 24px blurred preview), beside the originals in
// imagery/. A real project's framework or image service does this work
// instead; this is for the examples and for projects without one.

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const WIDTHS = [480, 960, 1600];

const magick = (...args: string[]) =>
  execFileSync('magick', args, { stdio: 'inherit' });

/** Makes the sizes for every original in `projectRoot`/imagery/orig, or
 * only the named ones. Returns the names it made sizes for. */
export function makeSamples(projectRoot: URL, only?: string[]): string[] {
  const root = projectRoot.href.endsWith('/')
    ? projectRoot
    : new URL(projectRoot.href + '/');
  const dir = new URL('imagery/', root);
  const orig = new URL('orig/', dir);
  if (!existsSync(orig)) return [];
  const names = readdirSync(orig)
    .filter((f) => f.endsWith('.jpg'))
    .map((f) => f.slice(0, -'.jpg'.length))
    .filter((n) => !only || only.includes(n))
    .sort();
  for (const name of names) {
    const src = fileURLToPath(new URL(`${name}.jpg`, orig));
    for (const w of WIDTHS) {
      for (const ext of ['webp', 'jpg']) {
        magick(src, '-resize', `${w}x`, '-strip', '-quality', '80',
          fileURLToPath(new URL(`${name}-${w}.${ext}`, dir)));
      }
    }
    magick(src, '-resize', '24x', '-blur', '0x1', '-strip',
      '-quality', '60', fileURLToPath(new URL(`${name}-preview.jpg`, dir)));
  }
  return names;
}
