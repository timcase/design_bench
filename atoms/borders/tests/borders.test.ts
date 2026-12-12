import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LINES, widths } from '../src/borders.ts';

test('outline and emphasis follow the lines choice', () => {
  assert.deepEqual(
    Object.keys(LINES).map((l) => {
      const w = widths(l as keyof typeof LINES);
      return [l, w.outline, w.emphasis];
    }),
    [
      ['thin', 1, 2],
      ['bold', 2, 3],
      ['heavy', 3, 4],
    ],
  );
});

test('emphasis is always one px more than the outline', () => {
  for (const l of Object.keys(LINES) as (keyof typeof LINES)[]) {
    const w = widths(l);
    assert.equal(w.emphasis, w.outline + 1);
  }
});

test('dividers and focus rings are the same for every choice', () => {
  for (const l of Object.keys(LINES) as (keyof typeof LINES)[]) {
    const w = widths(l);
    assert.equal(w.divider, 1);
    assert.equal(w.focus, 2);
    assert.equal(w.focusOffset, 2);
  }
});
