import { describe, expect, it } from 'vitest';
import {
  emitBaseCss,
  emitFontsCss,
  emitSemanticCss,
  emitTokensCss,
  fontFileName,
} from '../src/css.ts';
import { parseProject } from '../src/project.ts';
import { resolveSystem } from '../src/system.ts';
import { ECO, ECO_FACTS } from './helpers.ts';

const text =
  ECO.replace(
    'static Bricolage Grotesque: no',
    'static Bricolage Grotesque: yes',
  ) + 'italic Caption: Body M\n';
const s = resolveSystem(parseProject('eco_critter', text), ECO_FACTS);
const tokens = emitTokensCss(s);
const semantic = emitSemanticCss(s);
const fonts = emitFontsCss(s);
const base = emitBaseCss(s);
const face = (name: string) => s.faces.find((f) => f.family === name)!;

/** The body of the first rule whose selector line matches. */
function rule(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  expect(start, `rule ${selector}`).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf('}', start));
}

describe('fontFileName', () => {
  it('names variable, static and italic files', () => {
    expect(fontFileName(face('Inter'), 'variable', false)).toBe(
      'inter-variable.woff2',
    );
    expect(fontFileName(face('Bricolage Grotesque'), 700, false)).toBe(
      'bricolage-grotesque-700.woff2',
    );
    expect(fontFileName(face('Inter'), 'variable', true)).toBe(
      'inter-variable-italic.woff2',
    );
  });
});

describe('tokens.css', () => {
  it('writes the family stack with adjusted fallbacks', () => {
    const decl = tokens.slice(tokens.indexOf('--font-neo-grotesque:'));
    const value = decl.slice(0, decl.indexOf(';'));
    expect(value).toMatch(/^--font-neo-grotesque:\s+Inter,/);
    expect(value).toContain('"Inter Fallback Roboto"');
    expect(value.trim().endsWith('sans-serif')).toBe(true);
  });

  it('writes sizes, weights and line heights', () => {
    expect(tokens).toContain(
      '--font-size-00: clamp(0.75rem, 0.8205rem - 0.0909vw, 0.8rem);',
    );
    expect(tokens).toContain('--font-weight-5: 500;');
    expect(tokens).toContain('--font-lineheight-0: 1.1;');
  });

  it('writes the shared measure token', () => {
    expect(tokens).toContain('--measure: 65ch;');
  });
});

describe('semantic.css', () => {
  it('writes four tokens per style', () => {
    expect(semantic).toContain('--headline-m-size: var(--font-size-2);');
    expect(semantic).toContain('--headline-m-weight: var(--font-weight-4);');
    expect(semantic).toContain(
      '--headline-m-lineheight: var(--font-lineheight-1);',
    );
    expect(semantic).toContain(
      '--headline-m-family: var(--font-rounded-sans);',
    );
    expect(semantic.match(/^\s+--[a-z]+-[lms]-\w+:/gm)).toHaveLength(36);
  });
});

describe('fonts.css', () => {
  it('writes one static rule per Bricolage weight', () => {
    const rules = fonts.match(/font-family: "Bricolage Grotesque";/g);
    expect(rules).toHaveLength(2);
    expect(fonts).toContain('bricolage-grotesque-400.woff2');
    expect(fonts).toContain('bricolage-grotesque-700.woff2');
    expect(fonts).toContain('font-display: swap;');
  });

  it('writes a variable Inter and its italic', () => {
    expect(fonts).toContain('font-weight: 100 900;');
    expect(fonts).toContain('inter-variable-italic.woff2');
  });

  it('writes adjusted fallback faces', () => {
    expect(fonts).toContain('font-family: "Inter Fallback Roboto";');
    expect(fonts).toContain('size-adjust: 107.35%;');
  });
});

describe('base.css', () => {
  it('wraps headings and body text', () => {
    expect(rule(base, '.display-l')).toContain('text-wrap: balance;');
    expect(rule(base, '.body-m')).toContain('text-wrap: pretty;');
  });

  it('writes italic variants on their base style', () => {
    const caption = rule(base, '.caption');
    expect(caption).toContain('font-style: italic;');
    expect(caption).toContain('var(--body-m-size)');
  });

  it('blocks fake italics for Bricolage', () => {
    expect(rule(base, '.display-l')).toContain('font-synthesis: none;');
    expect(rule(base, '.body-m')).not.toContain('font-synthesis');
  });

  it('writes the element rules', () => {
    expect(rule(base, 'table, .tabular')).toContain(
      'font-variant-numeric: tabular-nums;',
    );
    expect(rule(base, 'body')).toContain('overflow-wrap: anywhere;');
    expect(rule(base, 'p')).toContain('max-width: var(--measure);');
    expect(rule(base, 'strong, b')).toContain(
      'font-weight: var(--font-weight-7);',
    );
  });
});

describe('every file', () => {
  it('keeps lines to 80 characters', () => {
    for (const css of [tokens, semantic, fonts, base]) {
      for (const line of css.split('\n')) {
        expect(line.length, line).toBeLessThanOrEqual(80);
      }
    }
  });
});
