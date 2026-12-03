import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { buildProject } from '../src/build.ts';
import { parseProject } from '../src/project.ts';

function setup() {
  const root = mkdtempSync(join(tmpdir(), 'radius-'));
  for (const d of ['typography', 'sizing']) {
    mkdirSync(join(root, d, 'projects'), { recursive: true });
  }
  writeFileSync(
    join(root, 'typography', 'projects', 'kids.yaml'),
    'scale: 18px 1.5\nscale mobile: 16px 1.25\n',
  );
  writeFileSync(
    join(root, 'sizing', 'projects', 'game.yaml'),
    'typography: kids\ntarget: large\n',
  );
  const url = (d: string) => pathToFileURL(join(root, d) + '/');
  return {
    root,
    opts: {
      typographyDir: url('typography'),
      sizingDir: url('sizing'),
      distDir: url('dist'),
    },
  };
}

test('reads the control height through sizing and typography', () => {
  const { root, opts } = setup();
  const p = parseProject('game', 'sizing: game\nroundness: large');
  const { height } = buildProject(p, opts);
  assert.deepEqual(height, { mobile: 56, desktop: 63 });
  const css = readFileSync(join(root, 'dist', 'game', 'tokens.css'), 'utf8');
  assert.match(css, /Radius tokens for game/);
  assert.match(css, /control 19 → 21px/);
});

test('a missing sizing project is a clear error', () => {
  const { opts } = setup();
  const p = parseProject('game', 'sizing: nope');
  assert.throws(() => buildProject(p, opts), /no projects\/nope.yaml file/);
});
