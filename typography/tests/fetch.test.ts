import { afterAll, test } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { fetchFamily } from '../src/fetch.ts';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-fetch-'));
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

const META = 'filename: "Test-Regular.ttf"\nfilename: "Test-Bold.ttf"\n';

/** Stubs fetch: METADATA.pb and the regular face answer, bold 404s
 * unless `whole`. Restores the real fetch afterwards. */
async function withRepo(whole: boolean, run: () => Promise<void>) {
  const real = globalThis.fetch;
  globalThis.fetch = (async (url: string) => {
    if (url.endsWith('/ofl/testsans/METADATA.pb')) return new Response(META);
    if (url.includes('/ofl/testsans/Test-Regular.ttf')
      || (whole && url.includes('/ofl/testsans/Test-Bold.ttf'))) {
      return new Response(new Uint8Array([1, 2, 3]));
    }
    return new Response('', { status: 404 });
  }) as typeof fetch;
  const log = console.log;
  console.log = () => {};
  try {
    await run();
  } finally {
    globalThis.fetch = real;
    console.log = log;
  }
}

test('a fetch that fails partway leaves no family folder', async () => {
  const cache = path.join(tmp, 'partial');
  await withRepo(false, async () => {
    await assert.rejects(
      fetchFamily('Test Sans', pathToFileURL(cache + '/')),
      /could not download Test-Bold\.ttf/);
  });
  assert.deepEqual(fs.existsSync(cache) ? fs.readdirSync(cache) : [], []);
});

test('a whole fetch puts every file in the family folder', async () => {
  const cache = path.join(tmp, 'whole');
  await withRepo(true, () =>
    fetchFamily('Test Sans', pathToFileURL(cache + '/')));
  assert.deepEqual(fs.readdirSync(cache), ['test-sans']);
  assert.deepEqual(fs.readdirSync(path.join(cache, 'test-sans')).sort(),
    ['METADATA.pb', 'Test-Bold.ttf', 'Test-Regular.ttf']);
});
