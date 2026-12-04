import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { buildProject } from '../src/build.ts';
import { readDepth, readLines } from '../src/inputs.ts';
import { ProjectError, parseProject } from '../src/project.ts';

const ROOT = new URL('../', import.meta.url);
const distDir = pathToFileURL(
  mkdtempSync(join(tmpdir(), 'imagery-')) + '/',
);
const opts = {
  distDir,
  paletteDir: new URL('../color_palettes/', ROOT),
  bordersDir: new URL('../borders/', ROOT),
  elevationDir: new URL('../elevation/', ROOT),
};
const real = (name: string) =>
  parseProject(
    name,
    readFileSync(new URL(`projects/${name}.yaml`, ROOT), 'utf8'),
  );
const out = (name: string, file: string) =>
  new URL(`${name}/${file}`, distDir);

test('reads lines and depth from the other tools', () => {
  assert.deepEqual(readLines('playground', opts.bordersDir), {
    lines: 'bold',
    outline: 2,
  });
  assert.equal(readDepth('playground', opts.elevationDir), 'hard');
  assert.equal(readDepth('corpo', opts.elevationDir), 'outlined');
});

test('a missing borders file names the project', () => {
  assert.throws(
    () => readLines('nope', opts.bordersDir),
    /projects\/nope.yaml/,
  );
});

test('builds the three sample projects', () => {
  for (const name of ['corpo', 'playground', 'automotive_blog']) {
    buildProject(real(name), opts);
    assert.ok(existsSync(out(name, 'tokens.css')), name);
    assert.ok(existsSync(out(name, 'imagery.css')), name);
  }
  assert.ok(existsSync(out('corpo', 'pattern.svg')));
  assert.ok(!existsSync(out('automotive_blog', 'pattern.svg')));
});

test('playground: derived duotone, full edge', () => {
  buildProject(real('playground'), opts);
  const css = readFileSync(out('playground', 'tokens.css'), 'utf8');
  assert.match(css, /--image-duotone-dark: var\(--color-violet-base\);/);
  assert.match(css, /--image-duotone-light: var\(--color-coral-base\);/);
  assert.match(css, /--image-edge-width: var\(--border-width\);/);
});

test('corpo: tinted in its primary, faint edge, 55% scrim', () => {
  buildProject(real('corpo'), opts);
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
    () => buildProject(p, opts),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.path === 'photography.treatment' &&
      /teal/.test(e.message),
  );
});

test('every generated line is 80 characters or fewer', () => {
  for (const name of ['corpo', 'playground', 'automotive_blog']) {
    buildProject(real(name), opts);
    for (const f of ['tokens.css', 'imagery.css']) {
      for (const line of readFileSync(out(name, f), 'utf8').split('\n')) {
        assert.ok(line.length <= 80, `${name}/${f}: ${line}`);
      }
    }
  }
});
