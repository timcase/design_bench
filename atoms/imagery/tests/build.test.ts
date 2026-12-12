import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readConfig, toolOut } from '../../../core/src/project.ts';
import { buildProject } from '../src/build.ts';
import { readDepth, readLines } from '../src/inputs.ts';
import { ProjectError, parseProject } from '../src/project.ts';
import { emptyProject, exampleProject } from './fixture.ts';

const NAMES = ['corpo', 'playground', 'automotive_blog'];
const projects = new Map(NAMES.map((n) => [n, exampleProject(n)]));
const dirsOf = (name: string) => projects.get(name)!;
const real = (name: string) =>
  parseProject(name, readConfig(dirsOf(name).configDir, 'imagery'));
const out = (name: string, file: string) =>
  new URL(file, toolOut(dirsOf(name), 'imagery'));

test('reads lines and depth from the other tools', () => {
  const { configDir } = dirsOf('playground');
  assert.deepEqual(readLines(configDir), { lines: 'bold', outline: 2 });
  assert.equal(readDepth(configDir), 'hard');
  assert.equal(readDepth(dirsOf('corpo').configDir), 'outlined');
});

test('a missing borders config is a clear error', () => {
  assert.throws(
    () => readLines(emptyProject().configDir),
    /no config\/borders.yaml/,
  );
});

test('a reference to a missing file is an error', () => {
  const p = parseProject('corpo', 'references:\n  - imagery/nope.jpg');
  assert.throws(
    () => buildProject(p, dirsOf('corpo')),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.path === 'references' &&
      /references: imagery\/nope.jpg not found/.test(e.message),
  );
});

test('builds the three sample projects', () => {
  for (const name of NAMES) {
    buildProject(real(name), dirsOf(name));
    assert.ok(existsSync(out(name, 'tokens.css')), name);
    assert.ok(existsSync(out(name, 'imagery.css')), name);
  }
  assert.ok(existsSync(out('corpo', 'pattern.svg')));
  assert.ok(!existsSync(out('automotive_blog', 'pattern.svg')));
});

test('playground: derived duotone, full edge', () => {
  buildProject(real('playground'), dirsOf('playground'));
  const css = readFileSync(out('playground', 'tokens.css'), 'utf8');
  assert.match(css, /--image-duotone-dark: var\(--color-violet-base\);/);
  assert.match(css, /--image-duotone-light: var\(--color-coral-base\);/);
  assert.match(css, /--image-edge-width: var\(--border-width\);/);
});

test('corpo: tinted in its primary, faint edge, 55% scrim', () => {
  buildProject(real('corpo'), dirsOf('corpo'));
  const css = readFileSync(out('corpo', 'tokens.css'), 'utf8');
  assert.match(css, /--image-tint: var\(--color-denim-base\);/);
  assert.match(css, /--image-edge-width: 1px;/);
  assert.match(css, /var\(--color-black\) 55%/);
});

test('a treatment colour the palette lacks names the treatment', () => {
  const p = parseProject(
    'playground',
    'photography:\n  placements: [hero]\n  treatment: duotone teal coral',
  );
  assert.throws(
    () => buildProject(p, dirsOf('playground')),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.path === 'photography.treatment' &&
      /teal/.test(e.message),
  );
});

test('every generated line is 80 characters or fewer', () => {
  for (const name of NAMES) {
    buildProject(real(name), dirsOf(name));
    for (const f of ['tokens.css', 'imagery.css']) {
      for (const line of readFileSync(out(name, f), 'utf8').split('\n')) {
        assert.ok(line.length <= 80, `${name}/${f}: ${line}`);
      }
    }
  }
});
