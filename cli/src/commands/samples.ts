import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { makeSamples } from '../../../atoms/imagery/src/samples.ts';

/** design-bench samples [dir] [names]: sizes <dir>/imagery/orig/*.jpg.
 * A first argument that is a folder is the project; the rest (or all,
 * without one) name the originals to size. */
export function samples(args: string[]): number {
  const first = args[0];
  const isDir = first !== undefined && fs.existsSync(first)
    && fs.statSync(first).isDirectory();
  const dir = path.resolve(isDir ? first : '.');
  const names = isDir ? args.slice(1) : args;
  const made = makeSamples(pathToFileURL(dir + '/'),
    names.length ? names : undefined);
  for (const n of made) console.log(n);
  if (!made.length) {
    console.log(`no originals in ${path.join(dir, 'imagery/orig')}/`);
  }
  return 0;
}
