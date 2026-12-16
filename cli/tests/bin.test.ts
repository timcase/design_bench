import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const bin = new URL('../bin/design-bench.ts', import.meta.url);

function run(...args: string[]) {
  return spawnSync(process.execPath, [bin.pathname, ...args],
    { encoding: 'utf8' });
}

test('no command prints usage and exits 1', () => {
  const r = run();
  assert.equal(r.status, 1);
  assert.match(r.stdout,
    /init \| scaffold \| build \| dev \| samples \| fetch \| gallery/);
});

test('unknown command exits 1', () => {
  const r = run('nope');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Unknown command: nope/);
});
