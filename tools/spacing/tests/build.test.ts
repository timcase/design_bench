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
  const root = mkdtempSync(join(tmpdir(), 'spacing-'));
  mkdirSync(join(root, 'config'));
  if (withTypography) {
    writeFileSync(
      join(root, 'config', 'typography.yaml'),
      'scale: 18px 1.5\nscale mobile: 16px 1.25\n',
    );
  }
  return { root, dirs: projectDirs(pathToFileURL(root + '/')) };
}

test('writes spacing/tokens.css from config/typography.yaml', () => {
  const { root, dirs } = setup(true);
  const { scale } = buildProject(parseProject('game', ''), dirs);
  assert.equal(scale.steps.find((s) => s.name === '0')?.desktop, 18);
  const css = readFileSync(
    join(root, 'site', 'stylesheets', 'spacing', 'tokens.css'),
    'utf8',
  );
  assert.match(css, /--space-0/);
});

test('a missing typography config is a clear error', () => {
  const { dirs } = setup(false);
  assert.throws(
    () => buildProject(parseProject('game', ''), dirs),
    /no config\/typography.yaml/,
  );
});
