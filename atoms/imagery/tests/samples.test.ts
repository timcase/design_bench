import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { makeSamples } from '../src/samples.ts';
import { emptyProject } from './fixture.ts';

test('no originals means nothing to make', () => {
  assert.deepEqual(makeSamples(emptyProject().root), []);
});

test('sizes land beside the originals in imagery/', (t) => {
  try {
    execFileSync('magick', ['-version'], { stdio: 'ignore' });
  } catch {
    return t.skip('ImageMagick is not installed');
  }
  const { root } = emptyProject();
  mkdirSync(new URL('imagery/orig/', root), { recursive: true });
  for (const n of ['a', 'b']) {
    execFileSync('magick', ['-size', '64x48', 'xc:grey',
      fileURLToPath(new URL(`imagery/orig/${n}.jpg`, root))]);
  }
  assert.deepEqual(makeSamples(root, ['a']), ['a']);
  const has = (f: string) => existsSync(new URL(`imagery/${f}`, root));
  assert.ok(has('a-480.jpg') && has('a-960.webp') && has('a-1600.jpg'));
  assert.ok(has('a-preview.jpg'));
  assert.ok(!has('b-480.jpg'));
});
