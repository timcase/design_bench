import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { projectDirs } from '../../../core/src/project.ts';
import { buildProject } from '../src/build.ts';
import { parseProject } from '../src/project.ts';

test('writes site/stylesheets/motion/tokens.css in the project folder', () => {
  const root = mkdtempSync(join(tmpdir(), 'motion-'));
  mkdirSync(join(root, 'config'));
  writeFileSync(join(root, 'config', 'motion.yaml'), 'motion: expressive');
  const dirs = projectDirs(pathToFileURL(root + '/'));
  buildProject(parseProject('game', 'motion: expressive'), dirs);
  const css = readFileSync(
    join(root, 'site', 'stylesheets', 'motion', 'tokens.css'), 'utf8');
  assert.match(css, /Motion tokens for game/);
  assert.match(css, /--stagger: 30ms;/);
});
