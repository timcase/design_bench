import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { buildProject } from '../src/build.ts';
import { layoutCss } from '../src/css.ts';
import { parseProject } from '../src/project.ts';

test('writes layout.css and tokens.css for the project', () => {
  const root = mkdtempSync(join(tmpdir(), 'layout-'));
  buildProject(
    parseProject('p', 'grid min: 12rem'),
    pathToFileURL(root + '/'),
  );
  const read = (f: string) => readFileSync(join(root, 'p', f), 'utf8');
  assert.match(read('tokens.css'), /--grid-min: 12rem/);
  assert.equal(read('layout.css'), layoutCss());
});
