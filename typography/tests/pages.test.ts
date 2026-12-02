import { describe, expect, it } from 'vitest';
import {
  pickStyle,
  renderBlog,
  renderDashboard,
  renderIndex,
  renderReference,
} from '../src/pages.ts';
import { parseProject } from '../src/project.ts';
import { resolveSystem } from '../src/system.ts';
import { AUTO, AUTO_FACTS, ECO, ECO_FACTS } from './helpers.ts';

const eco = resolveSystem(parseProject('eco_critter', ECO), ECO_FACTS);
const auto = resolveSystem(
  parseProject('automotive_blog', AUTO),
  AUTO_FACTS,
);
const STYLE_CLASS = /\b(?:display|headline|title|body|label)-[lms]\b/g;

describe('pickStyle', () => {
  it('takes the first preference the project has', () => {
    expect(pickStyle(auto, ['Display M', 'Display L', 'Headline L'])).toBe(
      'Headline L',
    );
  });

  it('falls back to Body M', () => {
    expect(pickStyle(auto, ['Title M'])).toBe('Body M');
  });
});

describe('pages', () => {
  it('only use styles the project has', () => {
    const own = new Set(auto.styles.map((s) => s.slug));
    for (const page of [renderBlog(auto), renderDashboard(auto)]) {
      for (const c of page.match(STYLE_CLASS) ?? []) {
        expect(own.has(c), c).toBe(true);
      }
    }
  });

  it('link the four CSS files and preload one file per used face', () => {
    for (const page of [renderReference(eco), renderBlog(eco)]) {
      for (const f of ['fonts', 'tokens', 'semantic', 'base']) {
        expect(page).toContain(`href="${f}.css"`);
      }
      expect(page.match(/rel="preload"/g)).toHaveLength(2);
    }
  });

  it('use the palette when the project names one', () => {
    const page = renderBlog(eco);
    expect(page).toContain(
      'href="../../../color_palettes/dist/playground/tokens.css"',
    );
    expect(page).toContain(
      'href="../../../color_palettes/dist/playground/semantic.css"',
    );
  });

  it('define neutral colors without a palette', () => {
    const page = renderBlog(auto);
    expect(page).not.toContain('color_palettes');
    for (const v of ['--text:', '--text-muted:', '--background:',
      '--surface-1:']) {
      expect(page).toContain(v);
    }
  });

  it('list every style with its tokens and sizes on the reference', () => {
    const page = renderReference(eco);
    for (const st of eco.styles) {
      for (const p of ['size', 'weight', 'lineheight', 'family']) {
        expect(page).toContain(`--${st.slug}-${p}`);
      }
    }
    expect(page).toContain('360px');
    expect(page).toContain('1240px');
  });

  it('right-align numbers in the dashboard table', () => {
    const page = renderDashboard(eco);
    expect(page).toContain('<table');
    expect(page).toMatch(/<td class="num">/);
    // Must outrank `.dash td { text-align: left }`.
    expect(page).toMatch(/\.dash \.num\s*\{[^}]*text-align: right/);
  });

  it('index links every project', () => {
    const page = renderIndex(['corpo', 'eco_critter']);
    expect(page).toContain('href="corpo/reference.html"');
    expect(page).toContain('href="eco_critter/blog.html"');
  });
});

describe('palette colors', () => {
  it('color the blog kicker, photo and quote', () => {
    const page = renderBlog(eco);
    expect(page).toMatch(/\.kicker\s*\{[^}]*color: var\(--primary-text\)/);
    expect(page).toMatch(/\.photo\s*\{[^}]*var\(--primary-surface\)/);
    expect(page).toMatch(/blockquote\s*\{[^}]*var\(--primary\)/);
  });

  it('color the dashboard cards and header', () => {
    const page = renderDashboard(eco);
    expect(page).toMatch(/\.card\s*\{[^}]*var\(--primary-surface\)/);
    expect(page).toMatch(/\.card \.value\s*\{[^}]*var\(--primary-text\)/);
    // Must outrank `.dash th { border-bottom: ... }`.
    expect(page).toMatch(/\.dash thead th\s*\{[^}]*var\(--primary\)/);
  });

  it('show status in words and status colors', () => {
    const page = renderDashboard(eco);
    for (const k of ['success', 'info', 'warning']) {
      expect(page).toContain(`class="status ${k}"`);
      expect(page).toMatch(
        new RegExp(`\\.status\\.${k}\\s*\\{[^}]*var\\(--${k}-text\\)`),
      );
    }
    expect(page).toContain('Service due');
  });

  it('give pages without a palette fallback role colors', () => {
    const page = renderDashboard(auto);
    for (const v of ['--primary:', '--primary-text:', '--primary-surface:',
      '--primary-border:', '--success-text:', '--warning-surface:']) {
      expect(page).toContain(v);
    }
  });
});
