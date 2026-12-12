import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { projectDirs } from '../../../core/src/project.ts';
import { buildProject } from '../src/build.ts';
import { parseProject } from '../src/project.ts';

test('writes site/stylesheets/borders/tokens.css in the project folder', () => {
  const root = mkdtempSync(join(tmpdir(), 'borders-'));
  mkdirSync(join(root, 'config'));
  writeFileSync(join(root, 'config', 'borders.yaml'), 'lines: bold');
  const dirs = projectDirs(pathToFileURL(root + '/'));
  buildProject(parseProject('game', 'lines: bold'), dirs);
  const css = readFileSync(
    join(root, 'site', 'stylesheets', 'borders', 'tokens.css'), 'utf8');
  assert.match(css, /Border tokens for game/);
  assert.match(css, /--border-width: 2px;/);
});
