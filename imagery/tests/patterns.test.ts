import assert from 'node:assert/strict';
import { test } from 'node:test';
import { grainSvg, patternSvg } from '../src/patterns.ts';

const KINDS = ['grid', 'dots', 'contour'] as const;

test('each tile is a 48 unit SVG with short lines', () => {
  for (const kind of KINDS) {
    const svg = patternSvg(kind, 1);
    assert.ok(svg.startsWith('<svg'), kind);
    assert.match(svg, /viewBox="0 0 48 48"/);
    for (const line of svg.split('\n')) {
      assert.ok(line.length <= 80, `${kind}: ${line}`);
    }
  }
});

test('lines are drawn as wide as the border', () => {
  assert.match(patternSvg('grid', 2), /stroke-width="2"/);
  assert.match(patternSvg('contour', 1), /stroke-width="1"/);
});

test('contour is the same every time', () => {
  assert.equal(patternSvg('contour', 1), patternSvg('contour', 1));
});

test('contour lines start and end at the same height, so tiles join', () => {
  const paths = [...patternSvg('contour', 1).matchAll(/d="([^"]+)"/g)];
  assert.ok(paths.length >= 5);
  for (const [, d] of paths) {
    const nums = d.replace(/[ML]/g, ' ').trim().split(/[\s,]+/).map(Number);
    assert.equal(nums[0], 0);
    assert.equal(nums.at(-2), 48);
    assert.equal(nums[1], nums.at(-1));
  }
});

test('grain is a short-lined noise tile', () => {
  const svg = grainSvg();
  assert.match(svg, /feTurbulence/);
  for (const line of svg.split('\n')) assert.ok(line.length <= 80);
});
