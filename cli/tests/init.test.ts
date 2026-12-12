import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT, projectDirs } from '../../core/src/project.ts';
import { init, initCommand } from '../src/commands/init.ts';
import { runBuild } from '../src/pipeline.ts';
import { REGISTRY } from '../src/tools.ts';

const made: string[] = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

const tmpRoot = () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-init-'));
  made.push(tmp);
  return { tmp, url: pathToFileURL(tmp + '/') };
};

/** Runs initCommand with console output captured. */
function quietly(args: string[]): { code: number; out: string[] } {
  const out: string[] = [];
  const saved = [console.log, console.warn, console.error];
  console.log = console.warn = console.error =
    (...a: unknown[]) => { out.push(a.join(' ')); };
  try {
    return { code: initCommand(args), out };
  } finally {
    [console.log, console.warn, console.error] = saved;
  }
}

test('init writes config, scripts and .gitignore', () => {
  const { tmp, url } = tmpRoot();
  init(url);
  const files = fs.readdirSync(path.join(tmp, 'config')).sort();
  assert.deepEqual(files, REGISTRY.map((t) => `${t.name}.yaml`).sort());
  assert.equal(files.length, 11);
  for (const { name } of REGISTRY) {
    const tpl = new URL(`atoms/${name}/template.yaml`, REPO_ROOT);
    assert.equal(
      fs.readFileSync(path.join(tmp, 'config', `${name}.yaml`), 'utf8'),
      fs.readFileSync(tpl, 'utf8'));
  }
  const pkg = JSON.parse(fs.readFileSync(path.join(tmp, 'package.json'),
    'utf8'));
  assert.deepEqual(pkg.scripts,
    { scaffold: 'design-bench scaffold', build: 'design-bench build',
      dev: 'design-bench dev' });
  const gi = fs.readFileSync(path.join(tmp, '.gitignore'), 'utf8');
  assert.match(gi, /^dist\/$/m);
  assert.match(gi, /^\.preview\/$/m);
  assert.match(gi, /^site\/stylesheets\/$/m);
});

test('init writes a starter site/index.html that uses the system', () => {
  const { tmp, url } = tmpRoot();
  const { wrote } = init(url);
  assert.ok(wrote.includes('site/index.html'), wrote.join(', '));
  const html = fs.readFileSync(path.join(tmp, 'site/index.html'), 'utf8');
  assert.match(html,
    /<link rel="stylesheet" href="stylesheets\/system\.css">/);
  assert.doesNotMatch(html, /\/dist\//);
  assert.match(html, /<link rel="stylesheet" href="styles\.css">/);
  assert.ok(wrote.includes('site/styles.css'), wrote.join(', '));
  const css = fs.readFileSync(path.join(tmp, 'site/styles.css'), 'utf8');
  assert.match(css, /^\.button \{/m);
  assert.match(css, /^\.card \{/m);
  assert.match(css, /var\(--radius-control\)/);
  assert.doesNotMatch(html, /\.button \{|\.card \{/);
});

test('the starter page is titled with the project folder name', () => {
  const { tmp } = tmpRoot();
  const dir = path.join(tmp, 'acme-site');
  fs.mkdirSync(dir);
  init(pathToFileURL(dir + '/'));
  const html = fs.readFileSync(path.join(dir, 'site/index.html'), 'utf8');
  assert.match(html, /<title>acme-site<\/title>/);
  assert.doesNotMatch(html, /\{\{/);
});

test('the folder name is escaped in the starter page title', () => {
  const { tmp } = tmpRoot();
  const dir = path.join(tmp, 'R&D <lab>');
  fs.mkdirSync(dir);
  init(pathToFileURL(dir + '/'));
  const html = fs.readFileSync(path.join(dir, 'site/index.html'), 'utf8');
  assert.match(html, /<title>R&amp;D &lt;lab&gt;<\/title>/);
});

test('init writes a starter site/script.js that the page loads', () => {
  const { tmp, url } = tmpRoot();
  const { wrote } = init(url);
  assert.ok(wrote.includes('site/script.js'), wrote.join(', '));
  const html = fs.readFileSync(path.join(tmp, 'site/index.html'), 'utf8');
  assert.match(html, /<script src="script\.js" defer><\/script>/);
  const js = fs.readFileSync(path.join(tmp, 'site/script.js'), 'utf8');
  assert.match(js, /^\/\/ /);
});

test('init leaves an existing site/index.html alone', () => {
  const { tmp, url } = tmpRoot();
  fs.mkdirSync(path.join(tmp, 'site'));
  fs.writeFileSync(path.join(tmp, 'site/index.html'), 'mine');
  fs.writeFileSync(path.join(tmp, 'site/styles.css'), 'my css');
  fs.writeFileSync(path.join(tmp, 'site/script.js'), 'my js');
  const { wrote } = init(url);
  assert.ok(!wrote.includes('site/index.html'));
  assert.ok(!wrote.includes('site/styles.css'));
  assert.ok(!wrote.includes('site/script.js'));
  assert.equal(
    fs.readFileSync(path.join(tmp, 'site/index.html'), 'utf8'), 'mine');
  assert.equal(
    fs.readFileSync(path.join(tmp, 'site/styles.css'), 'utf8'), 'my css');
  assert.equal(
    fs.readFileSync(path.join(tmp, 'site/script.js'), 'utf8'), 'my js');
});

test('init writes into a folder whose name has # and %', () => {
  const { tmp } = tmpRoot();
  const dir = path.join(tmp, 'a#b%c');
  const { code } = quietly([dir]);
  assert.equal(code, 0);
  assert.ok(fs.existsSync(path.join(dir, 'config/color.yaml')));
  assert.ok(!fs.existsSync(path.join(tmp, 'a')));
});

test('a bad package.json stops init before config/ is made', () => {
  const { tmp } = tmpRoot();
  fs.writeFileSync(path.join(tmp, 'package.json'), '{ nope');
  const { code } = quietly([tmp]);
  assert.equal(code, 1);
  assert.ok(!fs.existsSync(path.join(tmp, 'config')));
});

test('init warns about differing scripts and leaves them', () => {
  const { tmp } = tmpRoot();
  const pkg = JSON.stringify({ scripts: {
    dev: 'vite', scaffold: 'design-bench scaffold',
    build: 'design-bench build' } });
  fs.writeFileSync(path.join(tmp, 'package.json'), pkg);
  const { code, out } = quietly([tmp]);
  assert.equal(code, 0);
  assert.equal(fs.readFileSync(path.join(tmp, 'package.json'), 'utf8'),
    pkg);
  assert.ok(!out.includes('wrote package.json'), out.join('\n'));
  assert.ok(out.some((l) => /scripts\.dev.*vite.*design-bench dev/
    .test(l)), out.join('\n'));
});

test('init keeps existing scripts and fields, appends ignores', () => {
  const { tmp, url } = tmpRoot();
  fs.writeFileSync(path.join(tmp, 'package.json'),
    JSON.stringify({ name: 'x', scripts: { dev: 'x' } }));
  fs.writeFileSync(path.join(tmp, '.gitignore'), 'node_modules\ndist/');
  init(url);
  const pkg = JSON.parse(fs.readFileSync(path.join(tmp, 'package.json'),
    'utf8'));
  assert.equal(pkg.name, 'x');
  assert.equal(pkg.scripts.dev, 'x');
  assert.equal(pkg.scripts.build, 'design-bench build');
  assert.equal(fs.readFileSync(path.join(tmp, '.gitignore'), 'utf8'),
    'node_modules\ndist/\n.preview/\nsite/stylesheets/\n');
});

test('second init throws and changes nothing', () => {
  const { tmp, url } = tmpRoot();
  init(url);
  const mtimes = () => ['package.json', '.gitignore', 'config/color.yaml']
    .map((f) => fs.statSync(path.join(tmp, f)).mtimeMs);
  const before = mtimes();
  assert.throws(() => init(url), /already exists; nothing changed/);
  assert.deepEqual(mtimes(), before);
});

test('fresh init builds with no failures', async () => {
  const { url } = tmpRoot();
  init(url);
  const r = await runBuild(projectDirs(url), REGISTRY);
  assert.deepEqual(r.failed.map((f) => `${f.tool}: ${f.error.message}`), []);
});
