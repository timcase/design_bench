import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT, TOOLS, projectDirs }
  from '../../core/src/project.ts';
import { affected, buildOrder, runBuild, writeSystemCss }
  from '../src/pipeline.ts';
import { REGISTRY, type Tool, cssOrder } from '../src/tools.ts';

const names = (ts: { name: string }[]) => ts.map((t) => t.name);

const made: string[] = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

function copyCorpo() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-'));
  made.push(tmp);
  const src = new URL('examples/corpo/', REPO_ROOT);
  fs.cpSync(src, tmp, { recursive: true });
  return { tmp, dirs: projectDirs(pathToFileURL(tmp + '/')) };
}

test('buildOrder puts dependencies first, each tool once', () => {
  const order = names(buildOrder());
  assert.deepEqual([...order].sort(), [...TOOLS].sort());
  const before = (a: string, b: string) =>
    assert.ok(order.indexOf(a) < order.indexOf(b), `${a} before ${b}`);
  before('color', 'typography');
  before('typography', 'radius');
  before('borders', 'imagery');
});

test('affected adds dependents in build order', () => {
  assert.deepEqual(names(affected(['typography'])),
    ['typography', 'spacing', 'sizing', 'radius']);
  assert.deepEqual(names(affected(['borders'])),
    ['borders', 'elevation', 'icons', 'imagery']);
});

test('cssOrder lists every css file in page link order', () => {
  assert.deepEqual(cssOrder(), [
    'typography/fonts.css',
    'color/tokens.css',
    'color/semantic.css',
    'typography/tokens.css',
    'typography/semantic.css',
    'typography/base.css',
    'spacing/tokens.css',
    'sizing/tokens.css',
    'radius/tokens.css',
    'borders/tokens.css',
    'elevation/tokens.css',
    'motion/tokens.css',
    'icons/tokens.css',
    'icons/icons.css',
    'imagery/tokens.css',
    'imagery/imagery.css',
    'layout/tokens.css',
    'layout/layout.css',
  ]);
});

test('a tool with no config fails alone', async () => {
  const { tmp, dirs } = copyCorpo();
  fs.rmSync(path.join(tmp, 'config/motion.yaml'));
  const r = await runBuild(dirs, REGISTRY);
  assert.deepEqual(r.failed.map((f) => f.tool), ['motion']);
  assert.match(r.failed[0].error.message, /no config\/motion\.yaml/);
  assert.equal(r.built.length, 10);
  assert.deepEqual(r.skipped, []);
});

test('a failed tool skips its dependents and keeps their output',
  async () => {
    const { tmp, dirs } = copyCorpo();
    const file = path.join(tmp, 'site/stylesheets/spacing/tokens.css');
    const kept = fs.readFileSync(file);
    fs.writeFileSync(path.join(tmp, 'config/typography.yaml'), ': : [\n');
    const r = await runBuild(dirs, REGISTRY);
    assert.deepEqual(r.failed.map((f) => f.tool), ['typography']);
    assert.deepEqual([...r.skipped].sort(),
      ['radius', 'sizing', 'spacing']);
    assert.ok(fs.readFileSync(file).equals(kept));
  });

test('changed lists only files whose bytes differ', async () => {
  const { tmp, dirs } = copyCorpo();
  await runBuild(dirs, REGISTRY);
  const again = await runBuild(dirs, REGISTRY);
  assert.deepEqual(again.changed, []);
  const cfg = path.join(tmp, 'config/motion.yaml');
  fs.writeFileSync(cfg,
    fs.readFileSync(cfg, 'utf8').replace(/motion: \w+/, 'motion: none'));
  const r = await runBuild(dirs, affected(['motion']));
  assert.ok(r.changed.every((c) => c.startsWith('site/stylesheets/motion/')));
});

const motion = REGISTRY.find((t) => t.name === 'motion')!;

test('a rebuild removes files the build no longer writes', async () => {
  const { tmp, dirs } = copyCorpo();
  await runBuild(dirs, [motion]);
  const stale = path.join(tmp, 'site/stylesheets/motion/old-face.woff2');
  fs.writeFileSync(stale, 'left over');
  const r = await runBuild(dirs, [motion]);
  assert.deepEqual(r.failed, []);
  assert.ok(!fs.existsSync(stale));
  assert.ok(fs.existsSync(
    path.join(tmp, 'site/stylesheets/motion/tokens.css')));
  assert.ok(
    r.changed.includes('site/stylesheets/motion/old-face.woff2'),
    r.changed.join('\n'));
});

test('a failed build leaves its output folder byte-identical', async () => {
  const { tmp, dirs } = copyCorpo();
  await runBuild(dirs, [motion]);
  const out = path.join(tmp, 'site/stylesheets/motion');
  fs.writeFileSync(path.join(out, 'extra.txt'), 'kept');
  const read = () => Object.fromEntries(fs.readdirSync(out).sort()
    .map((f) => [f, fs.readFileSync(path.join(out, f), 'utf8')]));
  const before = read();
  // Writes part of its output, then fails.
  const half: Tool = {
    ...motion,
    async build() {
      fs.writeFileSync(path.join(out, 'tokens.css'), 'half');
      fs.writeFileSync(path.join(out, 'new.css'), 'half');
      throw new Error('broke halfway');
    },
  };
  const r = await runBuild(dirs, [half]);
  assert.deepEqual(r.failed.map((f) => f.tool), ['motion']);
  assert.deepEqual(read(), before);
  assert.deepEqual(r.changed, []);
});

test('writeSystemCss imports every file in registry order', () => {
  const { tmp, dirs } = copyCorpo();
  writeSystemCss(dirs);
  const css = fs.readFileSync(
    path.join(tmp, 'site/stylesheets/system.css'), 'utf8');
  const imports = [...css.matchAll(/@import "\.\/(.+)";/g)].map((m) => m[1]);
  assert.deepEqual(imports, cssOrder());
});
