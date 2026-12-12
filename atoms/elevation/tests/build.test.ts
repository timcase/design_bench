import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { projectDirs } from '../../../core/src/project.ts';
import { buildProject } from '../src/build.ts';
import { parseProject } from '../src/project.ts';

function setup(borders: string) {
  const root = mkdtempSync(join(tmpdir(), 'elevation-'));
  mkdirSync(join(root, 'config'));
  writeFileSync(join(root, 'config', 'borders.yaml'), borders);
  return { root, dirs: projectDirs(pathToFileURL(root + '/')) };
}

test('writes elevation/tokens.css with offsets from borders', () => {
  const { root, dirs } = setup('lines: heavy');
  const out = buildProject(parseProject('game', 'depth: hard'), dirs);
  assert.equal(out.outline, 3);
  assert.deepEqual(out.warnings, []);
  const css = readFileSync(
    join(root, 'site', 'stylesheets', 'elevation', 'tokens.css'),
    'utf8',
  );
  assert.match(css, /Elevation tokens for game/);
  assert.match(css, /--resting-shadow: 0 5px 0 0 /);
});

test('hard with thin lines builds with a warning', () => {
  const { dirs } = setup('');
  const out = buildProject(parseProject('game', 'depth: hard'), dirs);
  assert.equal(out.warnings.length, 1);
  assert.match(out.warnings[0], /lines: bold/);
});

test('a missing borders config is an error naming it', () => {
  const root = mkdtempSync(join(tmpdir(), 'elevation-'));
  mkdirSync(join(root, 'config'));
  const dirs = projectDirs(pathToFileURL(root + '/'));
  assert.throws(
    () => buildProject(parseProject('other', ''), dirs),
    /no config\/borders.yaml/,
  );
});
