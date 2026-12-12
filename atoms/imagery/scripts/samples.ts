// Prepares the example projects' sample photos. Not part of any
// project's output: a real project's framework or image service does
// this work.
//
// Put originals in examples/<project>/imagery/orig/<name>.jpg (the list
// below says what each should show; credits go in that folder's
// CREDITS.md), then:
//
//   npm run samples                 # sizes and previews
//   npm run samples -- --stand-ins  # first make stand-ins for
//                                   # any original that is missing
//
// Writes the sizes beside the originals; see src/samples.ts.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { makeSamples } from '../src/samples.ts';

const EXAMPLES = new URL('../../../examples/', import.meta.url);

/** What each sample shows, so stand-ins can be swapped for photos. */
export const SAMPLES: Record<string, [name: string, shows: string][]> = {
  corpo: [
    ['hero', 'stock: colleagues working at a desk, natural light'],
    ['opener-1', 'stock: an office, people in the background'],
    ['opener-2', 'stock: a person on a call by a window'],
    ['portrait-1', 'a broker headshot, for avatars'],
  ],
  playground: [
    ['hero', 'kids outdoors exploring a meadow, in motion'],
    ['opener-1', 'a child with a magnifying glass on a log'],
    ['opener-2', 'kids by a pond looking for frogs'],
    ['critter-photo', 'a real beetle on a leaf (Content)'],
  ],
  automotive_blog: [
    ['hero', 'a classic car on a mountain road, panning shot'],
    ['opener-1', 'a road trip: car small in a wide landscape'],
    ['opener-2', 'restoration: hands on an engine'],
    ['detail', 'a close detail: headlight or wheel'],
    ['press', 'a press photo: car on a white studio background'],
    ['portrait-1', 'an author headshot, for avatars'],
  ],
};

const magick = (...args: string[]) =>
  execFileSync('magick', args, { stdio: 'inherit' });

function standIn(file: string, label: string, seed: number) {
  magick(
    '-seed', String(seed), '-size', '1600x1067',
    'plasma:grey70-grey25', '-blur', '0x12', '-colorspace', 'sRGB',
    '-gravity', 'center', '-pointsize', '48', '-fill', 'white',
    '-annotate', '+0+0', `stand-in: ${label}`,
    '-quality', '85', file,
  );
}

const standIns = process.argv.includes('--stand-ins');
let seed = 1;
for (const [project, samples] of Object.entries(SAMPLES)) {
  const root = new URL(`${project}/`, EXAMPLES);
  const orig = new URL('imagery/orig/', root);
  mkdirSync(orig, { recursive: true });
  for (const [name, shows] of samples) {
    const src = fileURLToPath(new URL(`${name}.jpg`, orig));
    seed++;
    if (!existsSync(src)) {
      if (!standIns) {
        console.warn(`missing ${project}/imagery/orig/${name}.jpg: ${shows}`);
        continue;
      }
      standIn(src, name, seed);
    }
  }
  for (const name of makeSamples(root)) console.log(`${project}/${name}`);
}
