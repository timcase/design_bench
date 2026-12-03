import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ProjectError, parseProject } from '../src/project.ts';

const parse = (text: string) => parseProject('demo', text);

const atKey = (path: string, pattern: RegExp) => (e: unknown) =>
  e instanceof ProjectError && e.path === path && pattern.test(e.message);

test('a family and a domain list', () => {
  assert.deepEqual(parse('family: phosphor\ndomain: [bird, paw-print]'), {
    name: 'demo',
    family: 'phosphor',
    domain: [{ name: 'bird', line: 2 }, { name: 'paw-print', line: 2 }],
  });
});

test('domain can span several lines, keeping each line', () => {
  const p = parse('family: lucide\ndomain:\n  - bird\n  # more\n  - bug');
  assert.deepEqual(p.domain, [
    { name: 'bird', line: 3 },
    { name: 'bug', line: 5 },
  ]);
});

test('no domain is fine', () => {
  assert.deepEqual(parse('family: carbon').domain, []);
  assert.deepEqual(parse('family: carbon\ndomain:').domain, []);
});

test('no family is an error: there is no default', () => {
  assert.throws(() => parse('domain: [bird]'), /no "family:" line/);
});

test('an unknown family names the choices', () => {
  assert.throws(() => parse('\nfamily: feather'),
    atKey('family', /unknown family "feather"; one of: .*phosphor/));
});

test('family twice is an error', () => {
  assert.throws(() => parse('family: lucide\nfamily: tabler'),
    /unique/);
});

test('a domain icon listed twice is an error', () => {
  assert.throws(() => parse('family: lucide\ndomain: [bird, bird]'),
    atKey('domain', /"bird" is listed twice \(line 2\)/));
});

test('domain names are icon names, in a list', () => {
  assert.throws(() => parse('family: lucide\ndomain: [Big Bird]'),
    atKey('domain', /list of icon names/));
  assert.throws(() => parse('family: lucide\ndomain: bird, bug'),
    atKey('domain', /list of icon names/));
});

test('comments, blank lines and unknown keys', () => {
  assert.equal(parse('# hi\n\nfamily: lucide # clean\n').family, 'lucide');
  assert.throws(() => parse('family: lucide\nsize: big'),
    atKey('size', /unknown key/));
  assert.throws(() => parse('family lucide'), /key: value/);
});
