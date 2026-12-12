import { cacheDir } from '../../../core/src/project.ts';
import { fetchFamily } from '../../../tools/typography/src/fetch.ts';

/** design-bench fetch <Family...>: caches Google Fonts families. */
export async function fetch(args: string[]): Promise<number> {
  if (args.length === 0) {
    console.error('usage: design-bench fetch <Family> [<Family> ...]');
    return 1;
  }
  try {
    for (const f of args) await fetchFamily(f, cacheDir('fonts'));
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
  return 0;
}
