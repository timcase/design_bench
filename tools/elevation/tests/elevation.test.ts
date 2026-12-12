import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEPTHS, FLAT, hardOffsets, levels, soft } from '../src/elevation.ts';

test('hard offsets follow the outline width', () => {
  assert.deepEqual(
    [1, 2, 3].map((w) => Object.values(hardOffsets(w))),
    [
      [3, 5, 6],
      [4, 6, 8],
      [5, 8, 10],
    ],
  );
});

test('soft shadows fall straight down, blur twice the drop', () => {
  assert.equal(
    soft(3),
    '0 0 4px var(--shadow-ambient), 0 8px 16px var(--shadow-key)',
  );
});

test('no level is ever "none"', () => {
  for (const d of DEPTHS) {
    for (const l of Object.values(levels(d, 'down', 2))) {
      assert.notEqual(l.shadow, 'none');
      assert.doesNotMatch(l.shadow, /inset/);
    }
  }
});

test('flat depths keep resting cards free of shadows', () => {
  assert.equal(levels('outlined', 'down', 1).resting.shadow, FLAT);
  assert.equal(levels('filled', 'down', 1).resting.shadow, FLAT);
  assert.notEqual(levels('soft', 'down', 1).resting.shadow, FLAT);
});

test('floating and overlay always have a line and a shadow', () => {
  for (const d of DEPTHS) {
    const v = levels(d, 'down', 1);
    for (const l of [v.floating, v.overlay]) {
      assert.ok(l.border && l.border !== 'transparent', d);
      assert.notEqual(l.shadow, FLAT, d);
    }
  }
});

test('hard shadows fall down or diagonally', () => {
  assert.match(levels('hard', 'down', 2).resting.shadow, /^0 4px 0 0 /);
  assert.match(
    levels('hard', 'diagonal', 2).resting.shadow,
    /^4px 4px 0 0 /,
  );
  assert.equal(levels('hard', 'diagonal', 2).raised.shift, '-2px -2px');
  assert.equal(levels('hard', 'down', 2).pressed.shift, '0 4px');
});

test('dark-mode surfaces never go past surface-2', () => {
  for (const d of DEPTHS) {
    for (const l of Object.values(levels(d, 'down', 1))) {
      assert.doesNotMatch(l.surface, /surface-[3-9]/);
    }
  }
});

test('raised is lighter than resting in dark mode', () => {
  const dark = (s: string) =>
    s.match(/light-dark\(.*, (.*)\)$/)?.[1] ?? s;
  const step = (s: string) =>
    ({ 'var(--background)': 0, 'var(--surface-1)': 1,
      'var(--surface-2)': 2 })[dark(s)] ?? -1;
  for (const d of DEPTHS) {
    const v = levels(d, 'down', 1);
    assert.ok(step(v.raised.surface) > step(v.resting.surface), d);
  }
});

test('a selected hard card stays raised', () => {
  const v = levels('hard', 'down', 2);
  assert.equal(v.selected.shadow, v.raised.shadow);
  assert.equal(v.selected.shift, v.raised.shift);
  for (const d of ['outlined', 'filled', 'soft'] as const) {
    const w = levels(d, 'down', 1);
    assert.equal(w.selected.shadow, w.resting.shadow, d);
    assert.equal(w.selected.shift, '0 0', d);
  }
});
