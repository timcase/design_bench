import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { edgeMode } from '../src/imagery.ts';
import { ProjectError, parseProject } from '../src/project.ts';

const parse = (text: string) => parseProject('demo', text);
const real = (name: string) =>
  parseProject(
    name,
    readFileSync(new URL(`../${name}_imagery`, import.meta.url), 'utf8'),
  );

/** Asserts the text fails on that line with a message matching re. */
function failsOn(text: string, line: number, re: RegExp) {
  assert.throws(
    () => parse(text),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.line === line &&
      e.message.startsWith(`line ${line}:`) &&
      re.test(e.message),
  );
}

test('corpo parses', () => {
  const p = real('corpo');
  assert.equal(p.moments.get('sign-in'), 'abstract');
  assert.equal(p.moments.get('hero'), 'photography');
  assert.equal(p.treatment, 'tinted');
  assert.equal(p.pattern, 'contour');
  assert.deepEqual(p.avoid.length, 3);
});

test('playground parses', () => {
  const p = real('playground');
  assert.equal(p.moments.get('empty'), 'illustration');
  assert.equal(p.treatment, 'duotone');
  assert.deepEqual(p.traits.illustration.character, ['characters']);
});

test('automotive_blog parses', () => {
  const p = real('automotive_blog');
  assert.equal(p.blurPreview, true);
  assert.deepEqual(p.traits.photography.framing, [
    'detail',
    'subject',
    'scene',
  ]);
});

test('defaults when left out', () => {
  const p = parse('');
  assert.deepEqual(p.mediums, []);
  assert.equal(p.moments.size, 0);
  assert.equal(p.treatment, 'natural');
  assert.deepEqual(p.treatmentColours, []);
  assert.equal(p.pattern, 'grid');
  assert.equal(p.grain, false);
  assert.equal(p.blurPreview, false);
});

test('treatment colours', () => {
  const p = parse('photography: hero\ntreatment: duotone violet coral');
  assert.deepEqual(p.treatmentColours, ['violet', 'coral']);
  assert.equal(p.treatmentLine, 2);
});

test('an unknown key', () => {
  failsOn('# x\ncolour: red', 2, /unknown key "colour"/);
});

test('a line without a colon', () => {
  failsOn('photography hero', 1, /key: value/);
});

test('an unknown moment', () => {
  failsOn('photography: lobby', 1, /lobby/);
});

test('a moment under two mediums fails on the second', () => {
  failsOn('photography: hero\nillustration: empty, hero', 2, /hero/);
});

test('a moment twice under one medium', () => {
  failsOn('photography: hero, hero', 1, /hero/);
});

test('duotone needs no colours or two', () => {
  failsOn('photography: hero\ntreatment: duotone violet', 2, /two/);
});

test('tinted takes at most one colour', () => {
  failsOn('photography: hero\ntreatment: tinted a b', 2, /one/);
});

test('natural and mono take no colours', () => {
  failsOn('photography: hero\ntreatment: mono navy', 2, /no colour/);
});

test('an unknown treatment', () => {
  failsOn('photography: hero\ntreatment: sepia', 2, /sepia/);
});

test('treatment without photography fails on the treatment line', () => {
  failsOn('illustration: empty\n\ntreatment: tinted', 3, /photography/);
});

test('natural treatment needs no photography', () => {
  assert.equal(parse('treatment: natural').treatment, 'natural');
});

test('a pattern without abstract', () => {
  failsOn('abstract pattern: dots', 1, /abstract:/);
});

test('an unknown pattern', () => {
  failsOn('abstract: sign-in\nabstract pattern: waves', 2, /waves/);
});

test('a trait for a medium the file does not use', () => {
  failsOn('photography: hero\nillustration fill: flat', 2, /illustration/);
});

test('an unknown trait', () => {
  failsOn('photography: hero\nphotography mood: calm', 2, /mood/);
});

test('an unknown trait word', () => {
  failsOn('photography: hero\nphotography light: neon', 2, /neon/);
});

test('two words for a single-word trait', () => {
  failsOn(
    'photography: hero\nphotography light: natural, studio',
    2,
    /one word/,
  );
});

test('yes and no settings', () => {
  assert.equal(parse('grain: yes').grain, true);
  assert.equal(parse('blur preview: no').blurPreview, false);
  failsOn('grain: maybe', 1, /yes or no/);
});

test('edge is full only for heavy lines on cards with lines', () => {
  assert.equal(edgeMode('bold', 'hard'), 'full');
  assert.equal(edgeMode('heavy', 'outlined'), 'full');
  assert.equal(edgeMode('bold', 'soft'), 'faint');
  assert.equal(edgeMode('bold', 'filled'), 'faint');
  assert.equal(edgeMode('thin', 'outlined'), 'faint');
});
