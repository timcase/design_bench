import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { edgeMode } from '../src/imagery.ts';
import { ProjectError, parseProject } from '../src/project.ts';

const parse = (text: string) => parseProject('demo', text);
const real = (name: string) =>
  parseProject(
    name,
    readFileSync(
      new URL(`../../../examples/${name}/config/imagery.yaml`, import.meta.url),
      'utf8',
    ),
  );

/** Asserts the text fails at that key with a message matching re. */
function failsAt(text: string, path: string, re: RegExp) {
  assert.throws(
    () => parse(text),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.path === path &&
      e.message.startsWith(`${path}:`) &&
      re.test(e.message),
  );
}

test('corpo parses', () => {
  const p = real('corpo');
  assert.equal(p.placements.get('sign-in'), 'abstract');
  assert.equal(p.placements.get('hero'), 'photography');
  assert.equal(p.treatment, 'tinted');
  assert.equal(p.pattern, 'contour');
  assert.deepEqual(p.avoid.length, 3);
});

test('playground parses', () => {
  const p = real('playground');
  assert.equal(p.placements.get('empty'), 'illustration');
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
  assert.equal(p.placements.size, 0);
  assert.equal(p.treatment, 'natural');
  assert.deepEqual(p.treatmentColours, []);
  assert.equal(p.pattern, 'grid');
  assert.equal(p.grain, false);
  assert.equal(p.blurPreview, false);
});

test('mediums in file order', () => {
  const p = parse('illustration:\n  placements: [empty]\n' +
    'photography:\n  placements: [hero]');
  assert.deepEqual(p.mediums, ['illustration', 'photography']);
});

test('a medium that fills no placement changes nothing', () => {
  const p = parse(
    'abstract:\n  placements: []\n  pattern: dots\n' +
      'photography:\n  treatment: mono\n  light: studio',
  );
  assert.deepEqual(p, parse(''));
});

test('its settings are still checked', () => {
  failsAt('abstract:\n  pattern: waves', 'abstract.pattern', /waves/);
});

test('treatment colours', () => {
  const p = parse(
    'photography:\n  placements: [hero]\n  treatment: duotone violet coral',
  );
  assert.deepEqual(p.treatmentColours, ['violet', 'coral']);
});

test('references and avoid are lists', () => {
  const p = parse('references: [a.jpg, b.jpg]\navoid:\n  - handshakes');
  assert.deepEqual(p.references, ['a.jpg', 'b.jpg']);
  assert.deepEqual(p.avoid, ['handshakes']);
});

test('an unknown key', () => {
  failsAt('# x\ncolour: red', 'colour', /unknown key/);
});

test('a line without a colon', () => {
  assert.throws(() => parse('photography hero'), /key: value/);
});

test('a medium needs its settings indented under it', () => {
  failsAt('photography: hero', 'photography', /indented/);
});

test('the old moments key points to placements', () => {
  failsAt('photography:\n  moments: [hero]', 'photography.moments',
    /renamed to placements/);
});

test('an unknown placement', () => {
  failsAt('photography:\n  placements: [lobby]', 'photography.placements',
    /lobby/);
});

test('a placement under two mediums fails on the second', () => {
  failsAt('photography:\n  placements: [hero]\n' +
    'illustration:\n  placements: [empty, hero]', 'illustration.placements',
    /hero/);
});

test('a placement twice under one medium', () => {
  failsAt('photography:\n  placements: [hero, hero]', 'photography.placements',
    /hero/);
});

const treatment = (t: string) =>
  `photography:\n  placements: [hero]\n  treatment: ${t}`;

test('duotone needs no colours or two', () => {
  failsAt(treatment('duotone violet'), 'photography.treatment', /two/);
});

test('tinted takes at most one colour', () => {
  failsAt(treatment('tinted a b'), 'photography.treatment', /one/);
});

test('natural and mono take no colours', () => {
  failsAt(treatment('mono navy'), 'photography.treatment', /no colour/);
});

test('an unknown treatment', () => {
  failsAt(treatment('sepia'), 'photography.treatment', /sepia/);
});

test('treatment belongs to photography', () => {
  failsAt('illustration:\n  placements: [empty]\n  treatment: tinted',
    'illustration.treatment', /unknown key/);
});

test('a pattern belongs to abstract', () => {
  failsAt('photography:\n  pattern: dots', 'photography.pattern',
    /unknown key/);
});

test('an unknown pattern', () => {
  failsAt('abstract:\n  placements: [sign-in]\n  pattern: waves',
    'abstract.pattern', /waves/);
});

test('a trait of another medium', () => {
  failsAt('photography:\n  fill: flat', 'photography.fill',
    /unknown key/);
});

test('an unknown trait word', () => {
  failsAt('photography:\n  light: neon', 'photography.light', /neon/);
});

test('two words for a single-word trait', () => {
  failsAt('photography:\n  light: [natural, studio]', 'photography.light',
    /one word/);
});

test('yes and no settings', () => {
  assert.equal(parse('grain: yes').grain, true);
  assert.equal(parse('blur preview: no').blurPreview, false);
  failsAt('grain: maybe', 'grain', /yes or no/);
});

test('edge is full only for heavy lines on cards with lines', () => {
  assert.equal(edgeMode('bold', 'hard'), 'full');
  assert.equal(edgeMode('heavy', 'outlined'), 'full');
  assert.equal(edgeMode('bold', 'soft'), 'faint');
  assert.equal(edgeMode('bold', 'filled'), 'faint');
  assert.equal(edgeMode('thin', 'outlined'), 'faint');
});
