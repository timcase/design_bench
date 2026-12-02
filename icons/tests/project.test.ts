import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ProjectError, parseProject } from '../src/project.ts';

const parse = (text: string) => parseProject('demo', text);

const atLine = (line: number, pattern: RegExp) => (e: unknown) =>
  e instanceof ProjectError && e.line === line && pattern.test(e.message);

test('a family and a domain list', () => {
  assert.deepEqual(parse('family: phosphor\ndomain: bird, paw-print'), {
    name: 'demo',
    family: 'phosphor',
    domain: [{ name: 'bird', line: 2 }, { name: 'paw-print', line: 2 }],
  });
});

test('domain can span several lines, keeping each line', () => {
  const p = parse('family: lucide\ndomain: bird\n# more\ndomain: bug');
  assert.deepEqual(p.domain, [
    { name: 'bird', line: 2 },
    { name: 'bug', line: 4 },
  ]);
});

test('no domain is fine', () => {
  assert.deepEqual(parse('family: carbon').domain, []);
});

test('no family is an error: there is no default', () => {
  assert.throws(() => parse('domain: bird'), /no "family:" line/);
});

test('an unknown family names the choices, on its line', () => {
  assert.throws(() => parse('\nfamily: feather'),
    atLine(2, /unknown family "feather"; one of: .*phosphor/));
});

test('family twice is an error', () => {
  assert.throws(() => parse('family: lucide\nfamily: tabler'),
    atLine(2, /already set/));
});

test('a domain icon listed twice is an error', () => {
  assert.throws(() => parse('family: lucide\ndomain: bird, bird'),
    atLine(2, /"bird" is listed twice/));
});

test('domain names are icon names', () => {
  assert.throws(() => parse('family: lucide\ndomain: Big Bird'),
    atLine(2, /list of icon names/));
});

test('comments, blank lines and unknown keys', () => {
  assert.equal(parse('# hi\n\nfamily: lucide # clean\n').family, 'lucide');
  assert.throws(() => parse('family: lucide\nsize: big'),
    atLine(2, /unknown key "size"/));
  assert.throws(() => parse('family lucide'), atLine(1, /key: value/));
});
