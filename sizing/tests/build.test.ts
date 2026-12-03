import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { buildProject } from '../src/build.ts';
import { parseProject } from '../src/project.ts';

function setup() {
  const root = mkdtempSync(join(tmpdir(), 'sizing-'));
  mkdirSync(join(root, 'typography', 'projects'), { recursive: true });
  writeFileSync(
    join(root, 'typography', 'projects', 'kids.yaml'),
    'scale: 18px 1.5\nscale mobile: 16px 1.25\n',
  );
  return {
    root,
    opts: {
      typographyDir: pathToFileURL(join(root, 'typography') + '/'),
      distDir: pathToFileURL(join(root, 'dist') + '/'),
    },
  };
}

test('writes dist/<name>/tokens.css from the typography body size', () => {
  const { root, opts } = setup();
  const p = parseProject('game', 'typography: kids\ntarget: large');
  const { control } = buildProject(p, opts);
  assert.equal(control.desktop, 63);
  const css = readFileSync(join(root, 'dist', 'game', 'tokens.css'), 'utf8');
  assert.match(css, /Sizing tokens for game/);
});

test('a missing typography project is a clear error', () => {
  const { opts } = setup();
  const p = parseProject('game', 'typography: nope');
  assert.throws(() => buildProject(p, opts), /no projects\/nope.yaml file/);
});
