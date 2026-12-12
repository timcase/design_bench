import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { projectDirs } from '../../../core/src/project.ts';
import { buildProject } from '../src/build.ts';
import { parseProject } from '../src/project.ts';

function setup(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'radius-'));
  mkdirSync(join(root, 'config'));
  for (const [name, text] of Object.entries(files)) {
    writeFileSync(join(root, 'config', `${name}.yaml`), text);
  }
  return { root, dirs: projectDirs(pathToFileURL(root + '/')) };
}

const TYPOGRAPHY = 'scale: 18px 1.5\nscale mobile: 16px 1.25\n';

test('reads the control height through sizing and typography', () => {
  const { root, dirs } = setup({
    typography: TYPOGRAPHY,
    sizing: 'target: large\n',
  });
  const p = parseProject('game', 'roundness: large');
  const { height } = buildProject(p, dirs);
  assert.deepEqual(height, { mobile: 56, desktop: 63 });
  const css = readFileSync(
    join(root, 'site', 'stylesheets', 'radius', 'tokens.css'), 'utf8');
  assert.match(css, /Radius tokens for game/);
  assert.match(css, /control 19 → 21px/);
});

test('a missing sizing config is a clear error', () => {
  const { dirs } = setup({ typography: TYPOGRAPHY });
  const p = parseProject('game', '');
  assert.throws(() => buildProject(p, dirs), /no config\/sizing.yaml/);
});
