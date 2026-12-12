import assert from 'node:assert/strict';
import { test } from 'node:test';
import { restroke, spriteSvg, trim, wrap } from '../src/sprite.ts';

test('trim shrinks the box evenly around its centre', () => {
  assert.deepEqual(trim([24, 24, ''], 0.75), [3, 3, 18, 18]);
});

test('trim keeps a wide icon square, from its longer side', () => {
  assert.deepEqual(trim([576, 512, ''], 0.5), [144, 112, 288, 288]);
});

test('trim by 1 leaves the box alone', () => {
  assert.deepEqual(trim([24, 24, ''], 1), [0, 0, 24, 24]);
});

test('restroke sets one width and drops the drawn ones', () => {
  const body = '<g stroke="currentColor" stroke-width="2"><path ' +
    'stroke-width="1.5" d="M0 0"/></g>';
  const out = restroke(body, 2.5);
  assert.match(out, /^<g stroke-width="2.5">/);
  assert.equal(out.match(/stroke-width/g)!.length, 1);
});

test('wrap breaks at spaces, within 80 characters', () => {
  const line = Array.from({ length: 60 }, (_, i) => `w${i}`).join(' ');
  const lines = wrap(line);
  assert.ok(lines.length > 1);
  assert.ok(lines.every((l) => l.length <= 80));
  assert.equal(lines.join(' '), line);
});

test('wrap breaks packed path data before a minus or a command', () => {
  const d = 'c-7.4-15.3-19.6-26.8-33.5-35.6'.repeat(10);
  const lines = wrap(d);
  assert.ok(lines.every((l) => l.length <= 80));
  assert.equal(lines.join(''), d);
  for (const l of lines.slice(1)) assert.match(l, /^[-a-zA-Z]/);
});

test('the sprite has a header comment and one symbol per icon', () => {
  const svg = spriteSvg(['Do not edit.'], [
    { id: 'home', icon: [24, 24, ''], viewBox: [2, 2, 20, 20],
      body: '<path d="M0 0"/>' },
  ]);
  assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg">/);
  assert.match(svg, /<!--\n {2}Do not edit.\n-->/);
  assert.match(svg, /<symbol id="home" viewBox="2 2 20 20"/);
  assert.match(svg, /fill="currentColor">\n<path d="M0 0"\/>\n<\/symbol>/);
});
