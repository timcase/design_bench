import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { samples } from '../src/commands/samples.ts';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-samples-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

function quietly(args: string[]): { code: number; out: string[] } {
  const out: string[] = [];
  const log = console.log;
  console.log = (...a: unknown[]) => { out.push(a.join(' ')); };
  try {
    return { code: samples(args), out };
  } finally {
    console.log = log;
  }
}

test('samples takes the project folder as its first argument', () => {
  const { code, out } = quietly([tmp]);
  assert.equal(code, 0);
  assert.deepEqual(out,
    [`no originals in ${path.join(tmp, 'imagery/orig')}/`]);
});

test('without a folder, samples reads names from the arguments', () => {
  const { code, out } = quietly(['hero']);
  assert.equal(code, 0);
  assert.deepEqual(out,
    [`no originals in ${path.resolve('imagery/orig')}/`]);
});
