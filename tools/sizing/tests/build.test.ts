import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { projectDirs } from '../../../core/src/project.ts';
import { buildProject } from '../src/build.ts';
import { parseProject } from '../src/project.ts';

function setup(withTypography: boolean) {
  const root = mkdtempSync(join(tmpdir(), 'sizing-'));
  mkdirSync(join(root, 'config'));
  if (withTypography) {
    writeFileSync(
      join(root, 'config', 'typography.yaml'),
      'scale: 18px 1.5\nscale mobile: 16px 1.25\n',
    );
  }
  return { root, dirs: projectDirs(pathToFileURL(root + '/')) };
}

test('writes sizing/tokens.css from the typography body size', () => {
  const { root, dirs } = setup(true);
  const p = parseProject('game', 'target: large');
  const { control } = buildProject(p, dirs);
  assert.equal(control.desktop, 63);
  const css = readFileSync(
    join(root, 'site', 'stylesheets', 'sizing', 'tokens.css'), 'utf8');
  assert.match(css, /Sizing tokens for game/);
});

test('a missing typography config is a clear error', () => {
  const { dirs } = setup(false);
  const p = parseProject('game', '');
  assert.throws(() => buildProject(p, dirs), /no config\/typography.yaml/);
});
