// @vitest-environment jsdom
//
// Basic accessibility checks for the application's own interface using
// axe-core. jsdom has no layout engine, so axe's color-contrast rule is
// disabled here; interface contrast was checked by hand (see README).
// These checks do not evaluate generated palettes.

import axe from 'axe-core';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderCatalog } from '../src/ui/catalogView';
import { renderDetail } from '../src/ui/detailView';
import { defaultSettings } from '../src/generator/types';
import { catalogState, resetFilters } from '../src/ui/state';

async function audit(): Promise<axe.Result[]> {
  const result = await axe.run(document.body, {
    rules: { 'color-contrast': { enabled: false } },
  });
  return result.violations;
}

function mount(): HTMLElement {
  document.body.innerHTML =
    '<main id="main"></main><div id="toast" role="status"></div>';
  document.documentElement.lang = 'en';
  document.title = 'Color aesthetics';
  return document.getElementById('main')!;
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('interface accessibility', () => {
  beforeEach(() => {
    resetFilters();
    catalogState.text = '';
  });

  it('catalog has no axe violations', async () => {
    renderCatalog(mount());
    const violations = await audit();
    expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  it('detail view with variations has no axe violations', async () => {
    const root = mount();
    renderDetail(root, 'japandi', {
      settings: { ...defaultSettings, chroma: 'medium' },
      seed: 'a11y',
      selected: 1,
    });
    await flush();
    expect(root.querySelectorAll('.candidate').length).toBe(4);
    const violations = await audit();
    expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  it('gives every swatch copy control an accessible name', () => {
    renderCatalog(mount());
    const buttons = document.querySelectorAll('.strip-swatch');
    expect(buttons.length).toBe(28 * 4);
    for (const b of buttons) {
      expect(b.tagName).toBe('BUTTON');
      expect(b.getAttribute('aria-label')).toMatch(/^Copy #[0-9A-F]{6}$/);
    }
  });

  it('uses native, keyboard-operable controls for filters', () => {
    const root = mount();
    renderCatalog(root);
    const count = root.querySelector('.result-count')!;
    expect(count.textContent).toBe('28 aesthetics');
    const dark = root.querySelector<HTMLInputElement>(
      'input[type="checkbox"][value="dark"]',
    )!;
    dark.click();
    expect(count.textContent).toMatch(/^\d+ of 28 aesthetics$/);
    expect(catalogState.filters.lightness).toEqual(['dark']);
  });

  it('shows selection state in text, not only color', async () => {
    const root = mount();
    renderDetail(root, 'pop', {
      settings: defaultSettings,
      seed: 'state',
      selected: 2,
    });
    await flush();
    const selected = root.querySelector('.candidate.selected')!;
    expect(selected.textContent).toContain('Selected');
    expect(
      selected.querySelector<HTMLInputElement>('input[type="radio"]')!.checked,
    ).toBe(true);
    const adjustable = root.querySelectorAll('.mode-edit');
    expect(adjustable.length).toBe(6);
    for (const el of adjustable) expect(el.textContent).toBe('Adjustable');
  });
});
