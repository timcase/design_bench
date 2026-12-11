import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { REPO_ROOT, projectDirs } from '../../core/src/project.ts';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DEV_PATHS, previewPages, systemHtml } from '../src/system.ts';
import { cssOrder } from '../src/tools.ts';

const buggy = projectDirs(new URL('file:///work/buggy/'));
const html = systemHtml(buggy, DEV_PATHS(buggy));

test('the title and meta name the project', () => {
  assert.match(html, /<title>Buggy · Design system<\/title>/);
  assert.match(html,
    /<meta name="design-bench-project" content="buggy">/);
});

test('links follow cssOrder, one per file', () => {
  const linked = [...html.matchAll(
    /<link rel="stylesheet" href="\/site\/stylesheets\/([\w.\/]+)">/g,
  )].map((m) => m[1]);
  assert.equal(linked.length, 18);
  assert.deepEqual(linked, cssOrder());
});

test('no data-src, relative paths or placeholders remain', () => {
  assert.doesNotMatch(html, /data-src/);
  assert.doesNotMatch(html, /\.\.\//);
  assert.doesNotMatch(html, /%(TITLE|NAME|LINKS|SCRIPT)%/);
});

test('the script is served from the repo through /@fs', () => {
  const root = fileURLToPath(REPO_ROOT).replace(/\/$/, '');
  assert.ok(html.includes(
    `<script type="module" src="/@fs${root}/cli/system/main.js">`));
  assert.ok(fs.existsSync(`${root}/cli/system/main.js`));
});

test('multi-word names read as words', () => {
  const h = systemHtml(projectDirs(new URL('file:///w/automotive_blog/')),
    DEV_PATHS(buggy));
  assert.match(h, /<title>Automotive blog · Design system<\/title>/);
});

const REL = {
  sheets: '../stylesheets/', config: '../config/',
  imagery: '../imagery/', preview: '../preview/', script: 'main.js',
};

test('the paths ride in a meta tag', () => {
  const m = html.match(/<meta name="design-bench-paths" content="([^"]*)">/);
  assert.ok(m);
  const json = JSON.parse(m[1].replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&'));
  assert.deepEqual(json, {
    sheets: '/site/stylesheets/', config: '/config/',
    imagery: '/imagery/', preview: '/preview/',
  });
});

test('relative paths make every href and src relative', () => {
  const h = systemHtml(buggy, REL);
  const urls = [...h.matchAll(/\b(?:href|src)="([^"]*)"/g)]
    .map((m) => m[1]).filter((u) => !u.startsWith('#'));
  assert.ok(urls.length > 18);
  for (const u of urls) assert.doesNotMatch(u, /^\//, u);
  assert.match(h, /href="\.\.\/stylesheets\//);
});

test('an import map precedes the module script', () => {
  const h = systemHtml(buggy, REL, { importMap: { yaml: './yaml.js' } });
  const at = h.indexOf('<script type="importmap">{"imports":{"yaml"');
  assert.ok(at > 0);
  assert.ok(at < h.indexOf('<script type="module"'));
  assert.doesNotMatch(html, /importmap/);
});

test('previews list .preview pages, and vanish without any', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sys-'));
  try {
    previewsCase(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

function previewsCase(root: string): void {
  const d = projectDirs(pathToFileURL(root + '/'));
  assert.deepEqual(previewPages(d), []);
  assert.doesNotMatch(systemHtml(d, REL), /id="previews"/);
  fs.mkdirSync(path.join(root, '.preview/color'), { recursive: true });
  fs.mkdirSync(path.join(root, '.preview/motion'), { recursive: true });
  fs.writeFileSync(path.join(root, '.preview/color/swatches.html'), '');
  fs.writeFileSync(path.join(root, '.preview/color/a.txt'), '');
  fs.writeFileSync(path.join(root, '.preview/motion/m.html'), '');
  assert.deepEqual(previewPages(d),
    ['color/swatches.html', 'motion/m.html']);
  const h = systemHtml(d, REL);
  assert.match(h, /id="previews"/);
  assert.match(h, /href="\.\.\/preview\/color\/swatches\.html"/);
}

test('main.js has no root-relative string literals', () => {
  const js = fs.readFileSync(new URL('../system/main.js',
    import.meta.url), 'utf8');
  // A quote that opens a literal (after = ( , : [ or space), then /x.
  assert.doesNotMatch(js, /[=(,:\[\s]['"`]\/[^/*]/);
});
