import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { projectDirs } from '../../../core/src/project.ts';
import { buildProject } from '../src/build.ts';
import { layoutCss } from '../src/css.ts';
import { parseProject } from '../src/project.ts';

test('writes layout/{layout,tokens}.css under site/stylesheets', () => {
  const root = mkdtempSync(join(tmpdir(), 'layout-'));
  mkdirSync(join(root, 'config'));
  writeFileSync(join(root, 'config', 'layout.yaml'), 'grid min: 12rem');
  const dirs = projectDirs(pathToFileURL(root + '/'));
  buildProject(parseProject('p', 'grid min: 12rem'), dirs);
  const read = (f: string) =>
    readFileSync(join(root, 'site', 'stylesheets', 'layout', f), 'utf8');
  assert.match(read('tokens.css'), /--grid-min: 12rem/);
  assert.match(read('tokens.css'), /config\/layout\.yaml/);
  assert.equal(read('layout.css'), layoutCss());
});
