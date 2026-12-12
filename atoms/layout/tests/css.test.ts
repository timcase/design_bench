import assert from 'node:assert/strict';
import { test } from 'node:test';
import { layoutCss, tokensCss } from '../src/css.ts';
import { RATIO_NAMES, STEPS } from '../src/primitives.ts';

const css = layoutCss();
const squash = (s: string) => s.replace(/\s+/g, ' ').trim();

interface Rule {
  selectors: string[];
  decls: string[];
  at: number;
}

/** Every rule in the file, comments removed, whitespace collapsed. */
function rules(text: string): Rule[] {
  const bare = text.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...bare.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selectors: m[1].split(',').map(squash),
    decls: m[2].split(';').map(squash).filter(Boolean),
    at: m.index,
  }));
}

const all = rules(css);

/** The declarations of every rule whose selector list has `selector`. */
function rule(selector: string): string[] {
  const found = all.filter((r) => r.selectors.includes(selector));
  assert.ok(found.length > 0, `no rule for ${selector}`);
  return found.flatMap((r) => r.decls);
}

function has(selector: string, ...decls: string[]) {
  const got = rule(selector);
  for (const d of decls) {
    assert.ok(got.includes(d), `${selector} lacks "${d}"; has ${got}`);
  }
}

test('stack: a column with the step between children', () => {
  for (const s of STEPS) {
    has(`.stack-${s}`, 'display: flex', 'flex-direction: column');
    has(`.stack-${s} > *`, 'margin-block: 0');
    has(`.stack-${s} > * + *`, `margin-block-start: var(--space-${s})`);
  }
});

test('stack-split pushes the rest down, after every stack rule', () => {
  has('.stack-split', 'margin-block-end: auto');
  const split = all.find((r) => r.selectors.includes('.stack-split'))!;
  const lastStack = Math.max(
    ...all
      .filter((r) => r.selectors.some((s) => /^\.stack-\d/.test(s)))
      .map((r) => r.at),
  );
  assert.ok(split.at > lastStack);
});

test('cluster: a wrapping row, centred vertically, four spreads', () => {
  const spread = {
    '': 'flex-start',
    'end-': 'flex-end',
    'between-': 'space-between',
    'center-': 'center',
  };
  for (const s of STEPS) {
    has(
      `.cluster-${s}`,
      'display: flex',
      'flex-wrap: wrap',
      `gap: var(--space-${s})`,
      'align-items: center',
    );
    for (const [choice, value] of Object.entries(spread)) {
      has(`.cluster-${choice}${s}`, `justify-content: ${value}`);
    }
  }
});

test('center: measure or page width, with gutters', () => {
  for (const s of STEPS) {
    for (const [choice, width] of [
      ['measure', 'var(--measure)'],
      ['page', 'var(--page-width)'],
    ]) {
      has(
        `.center-${choice}-${s}`,
        'box-sizing: content-box',
        `max-inline-size: ${width}`,
        'margin-inline: auto',
        `padding-inline: var(--space-${s})`,
      );
    }
  }
});

test("frame: imagery's ratios, with a fallback, child fills it", () => {
  for (const { name, ratio } of RATIO_NAMES) {
    has(
      `.frame-${name}`,
      `aspect-ratio: var(--ratio-${name}, ${ratio})`,
      'overflow: hidden',
    );
    for (const el of ['img', 'video', 'iframe', 'canvas', 'svg']) {
      has(
        `.frame-${name} > ${el}`,
        'inline-size: 100%',
        'block-size: 100%',
        'object-fit: cover',
      );
    }
  }
});

test('sidebar: start or end, content width unless set, stacks at 50%', () => {
  for (const s of STEPS) {
    for (const [choice, side, main] of [
      ['start', ':first-child', ':last-child'],
      ['end', ':last-child', ':first-child'],
    ]) {
      const c = `.sidebar-${choice}-${s}`;
      has(c, 'display: flex', 'flex-wrap: wrap', `gap: var(--space-${s})`);
      has(
        `${c} > ${side}`,
        'flex-basis: var(--sidebar-width, auto)',
        'flex-grow: 1',
      );
      has(
        `${c} > ${main}`,
        'flex-basis: 0',
        'flex-grow: 999',
        'min-inline-size: 50%',
      );
    }
  }
});

test('switcher: switches at the threshold, stacks five or more', () => {
  for (const s of STEPS) {
    const c = `.switcher-${s}`;
    has(c, 'display: flex', 'flex-wrap: wrap', `gap: var(--space-${s})`);
    has(
      `${c} > *`,
      'flex-grow: 1',
      'flex-basis: calc((var(--switcher-threshold, var(--measure, 65ch))' +
        ' - 100%) * 999)',
    );
    has(`${c} > :nth-last-child(n+5)`, 'flex-basis: 100%');
    has(`${c} > :nth-last-child(n+5) ~ *`, 'flex-basis: 100%');
  }
});

test('grid: auto-fill columns at least 16rem, never over 100%', () => {
  for (const s of STEPS) {
    has(
      `.grid-${s}`,
      'display: grid',
      `gap: var(--space-${s})`,
      'grid-template-columns: repeat(auto-fill, ' +
        'minmax(min(var(--grid-min, 16rem), 100%), 1fr))',
    );
  }
});

test('cover: full height, cover-main centred', () => {
  for (const s of STEPS) {
    const c = `.cover-${s}`;
    has(
      c,
      'display: flex',
      'flex-direction: column',
      'min-block-size: var(--cover-min-height, 100svh)',
      `padding: var(--space-${s})`,
    );
    has(`${c} > *`, `margin-block: var(--space-${s})`);
    has(`${c} > :first-child:not(.cover-main)`, 'margin-block-start: 0');
    has(`${c} > :last-child:not(.cover-main)`, 'margin-block-end: 0');
    has(`${c} > .cover-main`, 'margin-block: auto');
  }
});

test('box: padding and nothing else', () => {
  for (const s of STEPS) {
    assert.deepEqual(rule(`.box-${s}`), [`padding: var(--space-${s})`]);
  }
});

test('reel: scrolls sideways with a thin visible scrollbar', () => {
  for (const s of STEPS) {
    has(
      `.reel-${s}`,
      'display: flex',
      'overflow-x: auto',
      `gap: var(--space-${s})`,
      `padding-block-end: var(--space-${s})`,
      'scrollbar-width: thin',
      'scrollbar-color: var(--border-strong) transparent',
    );
    has(`.reel-${s} > *`, 'flex: 0 0 var(--reel-item-width, auto)');
  }
});

test('imposter: centred with physical offsets, kept inside', () => {
  for (const s of STEPS) {
    const max = `calc(100% - var(--space-${s}) * 2)`;
    has(
      `.imposter-${s}`,
      'position: absolute',
      'top: 50%',
      'left: 50%',
      'transform: translate(-50%, -50%)',
      `max-inline-size: ${max}`,
      `max-block-size: ${max}`,
      'overflow: auto',
    );
  }
});

test('no bare classes and no detail steps', () => {
  const names = 'stack|cluster|center|sidebar|switcher|grid|cover|box|' +
    'reel|imposter';
  const bare = new RegExp(`\\.(${names})(?![-\\w])`);
  for (const r of all) {
    for (const s of r.selectors) {
      assert.doesNotMatch(s, bare, s);
      assert.doesNotMatch(s, /detail/, s);
    }
  }
});

test('lines fit 80 characters; the header ends with the notice', () => {
  for (const out of [css, tokensCss({ name: 'p', gridMin: '12rem' })]) {
    for (const line of out.split('\n')) {
      assert.ok(line.length <= 80, line);
    }
    assert.ok(
      out.includes(' * Generated by scripts/build.ts. Do not edit.\n */'),
    );
  }
});

test('tokens: nothing set gives no rule', () => {
  const out = tokensCss({ name: 'p' });
  assert.match(out, /Generated by scripts\/build\.ts/);
  assert.doesNotMatch(out, /:root/);
});

test('tokens: each setting becomes its property, alone', () => {
  for (const [field, prop] of [
    ['gridMin', '--grid-min'],
    ['sidebarWidth', '--sidebar-width'],
    ['switcherThreshold', '--switcher-threshold'],
  ]) {
    const out = tokensCss({ name: 'p', [field]: '12rem' });
    assert.match(out, /:root \{/);
    assert.ok(out.includes(`  ${prop}: 12rem;`), out);
    assert.equal(out.match(/^ {2}--/gm)?.length, 1, out);
  }
});
