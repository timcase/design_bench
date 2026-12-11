import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../src/commands/build.ts';
import { scaffold } from '../src/commands/scaffold.ts';

const made: string[] = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

const corpo = fileURLToPath(
  new URL('../../examples/corpo/', import.meta.url));

/** A temp project: corpo's config/, site/ and imagery/ only. */
function project(): string {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-build-'));
  made.push(tmp);
  for (const d of ['config', 'site', 'imagery']) {
    fs.cpSync(path.join(corpo, d), path.join(tmp, d), { recursive: true });
  }
  return tmp;
}

/** Runs build with console output captured. */
async function quietly(dir: string) {
  const out: string[] = [];
  const saved = [console.log, console.warn, console.error];
  console.log = console.warn = console.error =
    (...a: unknown[]) => { out.push(a.join(' ')); };
  try {
    return { code: await build([dir]), out: out.join('\n') };
  } finally {
    [console.log, console.warn, console.error] = saved;
  }
}

test('build copies site/ to dist/ after scaffolding', async () => {
  const tmp = project();
  const { code, out } = await quietly(tmp);
  assert.equal(code, 0, out);
  assert.match(out, /copied site\/ to dist\//);
  const read = (f: string) => fs.readFileSync(path.join(tmp, f), 'utf8');
  assert.equal(read('dist/index.html'), read('site/index.html'));
  assert.ok(fs.existsSync(path.join(tmp, 'dist/stylesheets/system.css')));
  assert.ok(!fs.existsSync(path.join(tmp, 'dist/.preview')));
  assert.ok(!fs.existsSync(path.join(tmp, 'dist/config')));
});

test('a file deleted from site/ is gone from dist/ next build',
  async () => {
    const tmp = project();
    fs.writeFileSync(path.join(tmp, 'site/extra.html'), 'x');
    assert.equal((await quietly(tmp)).code, 0);
    assert.ok(fs.existsSync(path.join(tmp, 'dist/extra.html')));
    fs.rmSync(path.join(tmp, 'site/extra.html'));
    assert.equal((await quietly(tmp)).code, 0);
    assert.ok(!fs.existsSync(path.join(tmp, 'dist/extra.html')));
  });

test('a broken config leaves dist/ untouched', async () => {
  const tmp = project();
  fs.mkdirSync(path.join(tmp, 'dist'));
  fs.writeFileSync(path.join(tmp, 'dist/marker'), 'keep');
  fs.writeFileSync(path.join(tmp, 'config/typography.yaml'), 'a: [');
  const { code, out } = await quietly(tmp);
  assert.equal(code, 1);
  assert.match(out, /scaffold failed; dist\/ not changed/);
  assert.equal(
    fs.readFileSync(path.join(tmp, 'dist/marker'), 'utf8'), 'keep');
  assert.ok(!fs.existsSync(path.join(tmp, 'dist/index.html')));
});

test('build without site/index.html fails', async () => {
  const tmp = project();
  fs.rmSync(path.join(tmp, 'site'), { recursive: true });
  const { code, out } = await quietly(tmp);
  assert.equal(code, 1);
  assert.match(out, /no site\/index.html to build/);
});

test('build after a scaffold still needs site/index.html', async () => {
  const tmp = project();
  fs.rmSync(path.join(tmp, 'site/index.html'));
  assert.equal(await scaffold([tmp]), 0);
  assert.ok(fs.existsSync(path.join(tmp, 'site/stylesheets')));
  const { code, out } = await quietly(tmp);
  assert.equal(code, 1);
  assert.match(out, /no site\/index.html to build/);
});

test('a failed copy leaves dist/ as it was', async (t) => {
  if (process.getuid?.() === 0) return t.skip('root ignores modes');
  const tmp = project();
  fs.mkdirSync(path.join(tmp, 'dist'));
  fs.writeFileSync(path.join(tmp, 'dist/marker'), 'keep');
  fs.mkdirSync(path.join(tmp, '.preview'));
  fs.chmodSync(tmp, 0o555);
  let result;
  try {
    result = await quietly(tmp);
  } finally {
    fs.chmodSync(tmp, 0o755);
  }
  assert.equal(result.code, 1, result.out);
  assert.match(result.out, /build failed/);
  assert.equal(
    fs.readFileSync(path.join(tmp, 'dist/marker'), 'utf8'), 'keep');
  assert.deepEqual(fs.readdirSync(tmp).filter((f) => /^dist\./.test(f)),
    []);
});
