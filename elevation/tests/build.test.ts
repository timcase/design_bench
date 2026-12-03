import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { buildProject } from '../src/build.ts';
import { parseProject } from '../src/project.ts';

function setup(lines: string) {
  const root = mkdtempSync(join(tmpdir(), 'elevation-'));
  mkdirSync(join(root, 'projects'));
  writeFileSync(join(root, 'projects', 'game.yaml'), lines);
  return {
    root,
    opts: {
      distDir: pathToFileURL(join(root, 'dist') + '/'),
      bordersDir: pathToFileURL(root + '/'),
    },
  };
}

test('writes dist/<name>/tokens.css with offsets from borders', () => {
  const { root, opts } = setup('lines: heavy');
  const out = buildProject(parseProject('game', 'depth: hard'), opts);
  assert.equal(out.outline, 3);
  assert.deepEqual(out.warnings, []);
  const css = readFileSync(join(root, 'dist', 'game', 'tokens.css'), 'utf8');
  assert.match(css, /Elevation tokens for game/);
  assert.match(css, /--resting-shadow: 0 5px 0 0 /);
});

test('hard with thin lines builds with a warning', () => {
  const { opts } = setup('');
  const out = buildProject(parseProject('game', 'depth: hard'), opts);
  assert.equal(out.warnings.length, 1);
  assert.match(out.warnings[0], /lines: bold/);
});

test('a missing borders file is an error naming it', () => {
  const { opts } = setup('');
  assert.throws(
    () => buildProject(parseProject('other', ''), opts),
    /no projects\/other.yaml file/,
  );
});
