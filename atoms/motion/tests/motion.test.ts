import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MOTIONS, spring, tokens } from '../src/motion.ts';

test('a spring starts at 0, ends at 1 and overshoots a little', () => {
  const s = spring(300, 18);
  assert.match(s.easing, /^linear\(0, /);
  assert.match(s.easing, /, 1\)$/);
  assert.ok(s.overshoot > 0.1 && s.overshoot < 0.2, `${s.overshoot}`);
  assert.equal(s.ms % 10, 0);
  assert.ok(s.ms > 500 && s.ms < 1000, `${s.ms}`);
});

test('more damping, less overshoot', () => {
  assert.ok(spring(300, 28).overshoot < spring(300, 10).overshoot);
});

test('spring stops are in time order', () => {
  const times = [...spring(300, 18).easing.matchAll(/ ([\d.]+)%/g)]
    .map((m) => Number(m[1]));
  for (let i = 1; i < times.length; i++) {
    assert.ok(times[i] > times[i - 1]);
  }
});

for (const m of MOTIONS) {
  test(`${m}: exits take two thirds, movement never ends early`, () => {
    const t = tokens(m);
    for (const r of [t.fast, t.mid, t.slow]) {
      assert.equal(r.exit, Math.round((r.enter * 2) / 3));
      assert.ok(r.move >= r.enter);
    }
    assert.ok(t.fast.enter < t.mid.enter && t.mid.enter < t.slow.enter);
  });
}

test('subtle moves with its entrance curve, no spring', () => {
  const t = tokens('subtle');
  assert.equal(t.easePop, t.easeEnter);
  assert.equal(t.mid.move, t.mid.enter);
  assert.equal(t.stagger, 0);
  assert.equal(t.pressScale, 1);
});

test('expressive springs, travels further and staggers', () => {
  const s = tokens('subtle');
  const e = tokens('expressive');
  assert.match(e.easePop, /^linear\(/);
  assert.ok(e.distance > s.distance);
  assert.ok(e.scale < s.scale);
  assert.ok(e.stagger > 0);
  assert.ok(e.mid.move > e.mid.enter);
});

test('exit and move curves are the same for every project', () => {
  assert.equal(tokens('subtle').easeExit, tokens('expressive').easeExit);
  assert.equal(tokens('subtle').easeMove, tokens('expressive').easeMove);
});
