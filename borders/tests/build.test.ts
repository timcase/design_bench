import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { buildProject } from '../src/build.ts';
import { parseProject } from '../src/project.ts';

test('writes dist/<name>/tokens.css', () => {
  const root = mkdtempSync(join(tmpdir(), 'borders-'));
  const distDir = pathToFileURL(join(root, 'dist') + '/');
  buildProject(parseProject('game', 'lines: bold'), { distDir });
  const css = readFileSync(join(root, 'dist', 'game', 'tokens.css'), 'utf8');
  assert.match(css, /Border tokens for game/);
  assert.match(css, /--border-width: 2px;/);
});
