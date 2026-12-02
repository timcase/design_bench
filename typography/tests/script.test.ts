import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

describe('build script', () => {
  it('fails on a project name that does not exist', () => {
    const r = spawnSync('node', ['scripts/build.ts', 'no_such_project'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('no_such_project');
  });
});
