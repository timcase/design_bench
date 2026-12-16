import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  findSites, gallery, titleOf, vercelConfig, vercelIgnore,
} from '../src/commands/gallery.ts';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-gallery-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

function built(dir: string, name: string): void {
  fs.mkdirSync(path.join(dir, name, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(dir, name, 'dist', 'index.html'), '<p>hi');
}

async function quietly(args: string[]) {
  const out: string[] = [];
  const { log, warn, error } = console;
  console.log = console.warn = console.error =
    (...a: unknown[]) => { out.push(a.join(' ')); };
  try {
    return { code: await gallery(args), out };
  } finally {
    Object.assign(console, { log, warn, error });
  }
}

function fixture(): string {
  const dir = fs.mkdtempSync(path.join(tmp, 'g-'));
  built(dir, 'verdant');
  built(dir, 'buggy');
  built(dir, 'a&b');
  built(dir, '.hidden');
  built(dir, 'node_modules');
  fs.mkdirSync(path.join(dir, 'unbuilt', 'site'), { recursive: true });
  return dir;
}

test('findSites lists built subfolders by name', () => {
  assert.deepEqual(findSites(fixture()), ['a&b', 'buggy', 'verdant']);
});

test('titleOf capitalises the folder name', () => {
  assert.equal(titleOf('buggy'), 'Buggy');
});

test('gallery writes cards, vercel.json and .vercelignore', async () => {
  const dir = fixture();
  fs.mkdirSync(path.join(dir, 'thumbnails'));
  fs.writeFileSync(path.join(dir, 'thumbnails', 'gone.webp'), '');
  fs.writeFileSync(path.join(dir, 'thumbnails', 'buggy.webp'), '');
  const { code } = await quietly([dir, '--no-thumbs']);
  assert.equal(code, 0);

  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.match(html, /<a class="site" href="buggy\/">Buggy<\/a>/);
  assert.match(html, /href="verdant\/system\/">System/);
  assert.match(html, /src="thumbnails\/buggy\.webp" alt="Buggy home page"/);
  assert.doesNotMatch(html, /thumbnails\/verdant\.webp/);
  assert.match(html, /href="a%26b\/">A&amp;b</);
  assert.doesNotMatch(html, /href="(unbuilt|\.hidden|node_modules)/);
  assert.ok(!fs.existsSync(path.join(dir, 'thumbnails', 'gone.webp')));

  const cfg = JSON.parse(
    fs.readFileSync(path.join(dir, 'vercel.json'), 'utf8'));
  assert.equal(cfg.trailingSlash, true);
  assert.deepEqual(cfg.rewrites[3],
    { source: '/buggy/', destination: '/buggy/dist/index.html' });

  const ignore = fs.readFileSync(path.join(dir, '.vercelignore'), 'utf8');
  assert.match(ignore, /^\/\*$/m);
  assert.match(ignore, /^!\/buggy\n\/buggy\/\*\n!\/buggy\/dist$/m);
});

test('gallery with no built sites exits 1 and writes nothing',
  async () => {
    const dir = fs.mkdtempSync(path.join(tmp, 'empty-'));
    const { code, out } = await quietly([dir]);
    assert.equal(code, 1);
    assert.match(out[0], /no <folder>\/dist\/index\.html/);
    assert.deepEqual(fs.readdirSync(dir), []);
  });

test('vercel helpers list one entry per site', () => {
  assert.equal(JSON.parse(vercelConfig(['x', 'y'])).rewrites.length, 6);
  assert.match(vercelIgnore(['x']), /!\/x\/dist/);
});
