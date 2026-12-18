import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  projectDirs, readConfig, exampleProjects, cacheDir,
} from '../src/project.ts';

function tmpRepo(): { dir: string; url: URL } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'db-core-'));
  return { dir, url: pathToFileURL(dir + '/') };
}

test('projectDirs derives the standard folders', () => {
  const d = projectDirs(new URL('file:///tmp/buggy/'));
  assert.equal(d.name, 'buggy');
  assert.ok(d.configDir.href.endsWith('buggy/config/'));
  assert.ok(d.siteDir.href.endsWith('buggy/site/'));
  assert.ok(d.stylesheetsDir.href.endsWith('buggy/site/stylesheets/'));
  assert.ok(d.distDir.href.endsWith('buggy/dist/'));
  assert.ok(d.previewDir.href.endsWith('buggy/.preview/'));
  assert.ok(d.fontsDir.href.endsWith('buggy/fonts/'));
});

test('readConfig returns text or throws for a missing file', () => {
  const { dir, url } = tmpRepo();
  fs.mkdirSync(path.join(dir, 'config'));
  fs.writeFileSync(path.join(dir, 'config/spacing.yaml'), 'base: 4\n');
  const d = projectDirs(url);
  assert.equal(readConfig(d.configDir, 'spacing'), 'base: 4\n');
  assert.throws(() => readConfig(d.configDir, 'motion'),
    /no config\/motion\.yaml/);
});

test('exampleProjects lists examples with a config folder', () => {
  const { dir, url } = tmpRepo();
  for (const n of ['b', 'a']) {
    fs.mkdirSync(path.join(dir, 'examples', n, 'config'),
      { recursive: true });
  }
  fs.mkdirSync(path.join(dir, 'examples', 'noconfig'));
  const all = exampleProjects(url, []);
  assert.deepEqual(all.map((p) => p.name), ['a', 'b']);
  assert.deepEqual(exampleProjects(url, ['b']).map((p) => p.name), ['b']);
  assert.throws(() => exampleProjects(url, ['nope']),
    /no example named nope/);
});

test('cacheDir honours XDG_CACHE_HOME', () => {
  const saved = process.env.XDG_CACHE_HOME;
  try {
    process.env.XDG_CACHE_HOME = '/x';
    assert.equal(cacheDir('fonts').href, 'file:///x/design-bench/fonts/');
    delete process.env.XDG_CACHE_HOME;
    assert.equal(cacheDir('icons').href,
      pathToFileURL(path.join(os.homedir(), '.cache',
        'design-bench', 'icons') + '/').href);
  } finally {
    if (saved === undefined) delete process.env.XDG_CACHE_HOME;
    else process.env.XDG_CACHE_HOME = saved;
  }
});
