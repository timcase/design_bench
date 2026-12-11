import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../src/commands/build.ts';

const made: string[] = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

const corpo = fileURLToPath(
  new URL('../../examples/corpo/', import.meta.url));

function project(dirs = ['config', 'site', 'imagery']): string {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-deploy-'));
  made.push(tmp);
  for (const d of dirs) {
    fs.cpSync(path.join(corpo, d), path.join(tmp, d), { recursive: true });
  }
  return tmp;
}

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

function files(root: string): string[] {
  return fs.readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => path.join(e.parentPath, e.name));
}

test('dist/system/ holds the page and its parts', async () => {
  const tmp = project();
  const { code, out } = await quietly(tmp);
  assert.equal(code, 0, out);
  const sys = path.join(tmp, 'dist/system');
  for (const f of ['index.html', 'main.js', 'wait.js', 'scroll.js',
    'vendor/culori.mjs', 'vendor/yaml/index.js', 'config/color.yaml']) {
    assert.ok(fs.existsSync(path.join(sys, f)), f);
  }
  const imgs = fs.readdirSync(path.join(sys, 'imagery'));
  assert.ok(imgs.some((f) => f.endsWith('-960.webp')));
  assert.ok(!imgs.some((f) => /-(480|1600)\./.test(f)), imgs.join());
});

test('imagery/CREDITS.md travels with the photos', async () => {
  const tmp = project();
  assert.ok(fs.existsSync(path.join(tmp, 'imagery/CREDITS.md')));
  assert.equal((await quietly(tmp)).code, 0);
  assert.ok(fs.existsSync(
    path.join(tmp, 'dist/system/imagery/CREDITS.md')));
});

test('no vendored script imports a bare specifier', async () => {
  const tmp = project();
  assert.equal((await quietly(tmp)).code, 0);
  const vendor = path.join(tmp, 'dist/system/vendor');
  const js = files(vendor).filter((f) => /\.m?js$/.test(f));
  assert.ok(js.length > 3);
  for (const f of js) {
    const src = fs.readFileSync(f, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(src, /\bfrom\s*['"][^./'"]/, f);
    assert.doesNotMatch(src, /\bimport\s*['"][^./'"]/, f);
  }
});

test('nothing under dist/system/ is root-relative', async () => {
  const tmp = project();
  assert.equal((await quietly(tmp)).code, 0);
  const sys = path.join(tmp, 'dist/system');
  for (const f of files(sys).filter((f) => f.endsWith('.html'))) {
    const html = fs.readFileSync(f, 'utf8');
    assert.doesNotMatch(html, /(href|src|srcset)="\//, f);
    assert.doesNotMatch(html, /url\(\s*['"]?\//, f);
  }
  const html = fs.readFileSync(path.join(sys, 'index.html'), 'utf8');
  const meta = html.match(/design-bench-paths" content="([^"]*)"/)![1]
    .replace(/&quot;/g, '"');
  for (const v of Object.values(JSON.parse(meta))) {
    assert.doesNotMatch(v as string, /^\//);
  }
  assert.match(html, /importmap/);
  assert.match(html, /src="main\.js"/);
});

test('previews link the deployed stylesheets', async () => {
  const tmp = project();
  assert.equal((await quietly(tmp)).code, 0);
  const page = fs.readFileSync(path.join(
    tmp, 'dist/system/preview/color/swatches.html'), 'utf8');
  assert.match(page, /\.\.\/\.\.\/\.\.\/stylesheets\/color\//);
  assert.doesNotMatch(page, /site\/stylesheets/);
});

test('every file the yaml build imports is copied', async () => {
  const tmp = project();
  assert.equal((await quietly(tmp)).code, 0);
  const root = path.join(tmp, 'dist/system/vendor/yaml');
  const seen = new Set<string>();
  const walk = (f: string) => {
    if (seen.has(f)) return;
    seen.add(f);
    assert.ok(fs.existsSync(f), f);
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(
      /(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g)) {
      walk(path.resolve(path.dirname(f), m[1]));
    }
  };
  walk(path.join(root, 'index.js'));
  assert.ok(seen.size > 3);
});

test('a project without imagery/ builds', async () => {
  const tmp = project(['config']);
  fs.writeFileSync(path.join(tmp, 'config/imagery.yaml'),
    'abstract:\n  placements: [sign-in]\n  pattern: grid\n');
  fs.mkdirSync(path.join(tmp, 'site'));
  fs.writeFileSync(path.join(tmp, 'site/index.html'), '<p>hi</p>');
  const { code, out } = await quietly(tmp);
  assert.equal(code, 0, out);
  assert.ok(fs.existsSync(path.join(tmp, 'dist/system/index.html')));
});

test('site/system/ is warned about; the system page wins', async () => {
  const tmp = project();
  fs.mkdirSync(path.join(tmp, 'site/system'));
  fs.writeFileSync(path.join(tmp, 'site/system/keep.txt'), 'x');
  const { code, out } = await quietly(tmp);
  assert.equal(code, 0, out);
  assert.match(out, /site\/system\//);
  const html = fs.readFileSync(
    path.join(tmp, 'dist/system/index.html'), 'utf8');
  assert.match(html, /design-bench-paths/);
  assert.ok(!fs.existsSync(path.join(tmp, 'dist/system/keep.txt')));
});

test('a failing system page leaves the old dist/ alone', async () => {
  const tmp = project();
  assert.equal((await quietly(tmp)).code, 0);
  fs.writeFileSync(path.join(tmp, 'dist/marker'), 'old');
  const page = path.join(tmp, 'imagery/hero-960.webp');
  assert.ok(fs.existsSync(page));
  fs.chmodSync(page, 0o000);
  try {
    const { code, out } = await quietly(tmp);
    assert.equal(code, 1, out);
    assert.match(out, /build failed/);
    assert.equal(fs.readFileSync(
      path.join(tmp, 'dist/marker'), 'utf8'), 'old');
    assert.deepEqual(fs.readdirSync(tmp).filter(
      (f) => f.includes('.tmp-')), []);
  } finally {
    fs.chmodSync(page, 0o644);
  }
});
