import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scaffold } from '../src/commands/scaffold.ts';

const made: string[] = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

const corpo = fileURLToPath(
  new URL('../../examples/corpo/', import.meta.url));

/** A temp project with an old-style page and .gitignore (or none). */
function project(page: string, gitignore: string | null): string {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-up-'));
  made.push(tmp);
  for (const d of ['config', 'site', 'imagery']) {
    fs.cpSync(path.join(corpo, d), path.join(tmp, d), { recursive: true });
  }
  fs.writeFileSync(path.join(tmp, 'site/index.html'), page);
  if (gitignore !== null) {
    fs.writeFileSync(path.join(tmp, '.gitignore'), gitignore);
  }
  return tmp;
}

async function quietly(dir: string) {
  const out: string[] = [];
  const saved = [console.log, console.warn, console.error];
  console.log = console.warn = console.error =
    (...a: unknown[]) => { out.push(a.join(' ')); };
  try {
    return { code: await scaffold([dir]), out: out.join('\n') };
  } finally {
    [console.log, console.warn, console.error] = saved;
  }
}

const OLD = '<link rel="stylesheet" href="/dist/system.css">\n';

test('an old project is warned and its .gitignore fixed once',
  async () => {
    const tmp = project(OLD, 'dist/\n.preview/\n');
    const first = await quietly(tmp);
    assert.equal(first.code, 0, first.out);
    assert.match(first.out, /site\/index\.html links \/dist\//);
    assert.match(first.out, /added site\/stylesheets\/ to \.gitignore/);
    const gi = path.join(tmp, '.gitignore');
    assert.equal(fs.readFileSync(gi, 'utf8'),
      'dist/\n.preview/\nsite/stylesheets/\n');
    const second = await quietly(tmp);
    assert.doesNotMatch(second.out, /added /);
    assert.equal(fs.readFileSync(gi, 'utf8'),
      'dist/\n.preview/\nsite/stylesheets/\n');
  });

test('any page under site/ is checked, and named', async () => {
  const tmp = project('<p>ok</p>', 'site/stylesheets/\n');
  fs.mkdirSync(path.join(tmp, 'site/about'));
  fs.writeFileSync(path.join(tmp, 'site/about/index.html'),
    '<script src=/dist/x.js></script>');
  const { out } = await quietly(tmp);
  assert.match(out, /site\/about\/index\.html links \/dist\//);
  assert.doesNotMatch(out, /site\/index\.html links/);
});

test('a link inside an HTML comment does not warn', async () => {
  const tmp = project(`<!-- ${OLD} -->\n<p>hi</p>`, '');
  const { out } = await quietly(tmp);
  assert.doesNotMatch(out, /links \/dist\//);
});

test('no .gitignore: none is created', async () => {
  const tmp = project(OLD, null);
  await quietly(tmp);
  assert.ok(!fs.existsSync(path.join(tmp, '.gitignore')));
});

test('a /system/ link warns, naming the file', async () => {
  const tmp = project('<a href="/system/">system</a>', '');
  fs.mkdirSync(path.join(tmp, 'site/about'));
  fs.writeFileSync(path.join(tmp, 'site/about/index.html'),
    '<img src=/system/imagery/a.webp>');
  const { out } = await quietly(tmp);
  assert.match(out, /site\/index\.html links \/system\/; link system\/ /);
  assert.match(out, /site\/about\/index\.html links \/system\//);
});

test('system/ links and commented /system/ links do not warn',
  async () => {
    const tmp = project(
      '<a href="system/">s</a><!-- <a href="/system/">x</a> -->', '');
    const { out } = await quietly(tmp);
    assert.doesNotMatch(out, /links \/system\//);
  });
