import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ProjectError,
  parseProject,
  parseTypeScale,
} from '../src/project.ts';

const parse = (text: string) => parseProject('demo', text);

test('medium target and page when left out', () => {
  const p = parse('typography: corpo\n');
  assert.equal(p.typography, 'corpo');
  assert.deepEqual(p.target, { name: 'medium', px: 40 });
  assert.deepEqual(p.page, { name: 'medium', css: '80rem' });
});

test('named targets', () => {
  assert.equal(parse('typography: x\ntarget: small').target.px, 32);
  assert.equal(parse('typography: x\ntarget: large').target.px, 56);
});

test('a target in px', () => {
  assert.deepEqual(parse('typography: x\ntarget: 48px').target, {
    name: 'custom',
    px: 48,
  });
});

test('a target below 24px is an error naming its key', () => {
  assert.throws(
    () => parse('typography: x\n\ntarget: 20px'),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.path === 'target' &&
      /24px/.test(e.message),
  );
});

test('a target above 80px is an error, probably a typo', () => {
  assert.throws(() => parse('typography: x\ntarget: 400'), /80px/);
});

test('an unknown target name is an error', () => {
  assert.throws(
    () => parse('typography: x\ntarget: huge'),
    /small, medium or large/,
  );
});

test('named pages', () => {
  assert.deepEqual(parse('typography: x\npage: narrow').page, {
    name: 'narrow',
    css: '64rem',
  });
  assert.deepEqual(parse('typography: x\npage: full').page, {
    name: 'full',
    css: 'none',
  });
});

test('an unknown page is an error', () => {
  assert.throws(
    () => parse('typography: x\npage: 60rem'),
    /narrow, medium or full/,
  );
});

test('comments and blank lines are ignored', () => {
  const p = parse('# hi\n\ntypography: x # the type\ntarget: small\n');
  assert.equal(p.typography, 'x');
  assert.equal(p.target.name, 'small');
});

test('typography is required', () => {
  assert.throws(() => parse('target: small'), /typography/);
});

test('an unknown key is an error naming its key', () => {
  assert.throws(
    () => parse('typography: x\nmeasure: 65ch'),
    (e: unknown) =>
      e instanceof ProjectError &&
      e.path === 'measure' &&
      /measure/.test(e.message),
  );
});

test('a line without a colon is an error', () => {
  assert.throws(() => parse('typography x'), /key: value/);
});

test('body sizes from a typography file', () => {
  const text = [
    'faces:',
    '  Inter:',
    '    fallback: neo-grotesque',
    'scale: 18px 1.5',
    "scale mobile: '16px 1.25'",
    'styles:',
    '  Body M:',
    '    step: 0',
    '    weight: 400',
  ].join('\n');
  assert.deepEqual(parseTypeScale(text), { mobile: 16, desktop: 18 });
});

test('a typography file without both scale lines is an error', () => {
  assert.throws(() => parseTypeScale('scale: 16px 1.2'), /scale mobile/);
});
