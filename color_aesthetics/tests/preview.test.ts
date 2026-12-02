// @vitest-environment jsdom
//
// The preview page: candidate switching, state preservation in the URL,
// compare and single modes, and accessibility of the page itself.

import axe from 'axe-core';
import { beforeEach, describe, expect, it } from 'vitest';
import { generateCandidates } from '../src/generator/generate';
import { defaultSettings, roleHexes } from '../src/generator/types';
import { getGenerationProfile } from '../src/model/profile';
import { renderDetail } from '../src/ui/detailView';
import {
  DESIGN_WIDTH,
  MOBILE_BEZEL,
  MOBILE_WIDTH,
  renderPreview,
} from '../src/ui/previewView';
import {
  detailHash,
  parseRoute,
  previewHash,
  type GeneratorState,
} from '../src/ui/state';

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};
const gen: GeneratorState = {
  settings: { ...defaultSettings, chroma: 'high', temperature: 'warm' },
  seed: 'specimen-1',
  selected: 1,
};
const candidates = generateCandidates(
  getGenerationProfile('fresh'),
  gen.settings,
  gen.seed!,
);

function mount(): HTMLElement {
  document.body.innerHTML = '<main id="main"></main>';
  document.documentElement.lang = 'en';
  document.title = 'Preview';
  return document.getElementById('main')!;
}

function hashState() {
  const r = parseRoute(location.hash);
  if (r.view !== 'preview') throw new Error('expected preview route');
  return r;
}

const pick = (root: HTMLElement, name: string, value: string) => {
  const input = root.querySelector<HTMLInputElement>(
    `input[name="${name}"][value="${value}"]`,
  )!;
  input.checked = true;
  input.dispatchEvent(new Event('change'));
};

describe('preview URLs', () => {
  it('round-trip aesthetic, seed, settings, pick, mode and device', () => {
    const hash = previewHash('fresh', gen, 'single', 'mobile');
    const r = parseRoute(hash);
    if (r.view !== 'preview') throw new Error('expected preview');
    expect(r.id).toBe('fresh');
    expect(r.generator.seed).toBe('specimen-1');
    expect(r.generator.settings).toEqual(gen.settings);
    expect(r.generator.selected).toBe(1);
    expect(r.generator.linkVersion).toBe(3);
    expect(r.mode).toBe('single');
    expect(r.device).toBe('mobile');
  });

  it('keep the detail view URLs unchanged', () => {
    expect(detailHash('fresh', gen)).toBe(
      '#/aesthetic/fresh?gen=3&seed=specimen-1&temperature=warm&chroma=high' +
        '&pick=1',
    );
  });
});

describe('preview page', () => {
  beforeEach(() => {
    history.replaceState(null, '', '#/');
  });

  it('compares all four candidates in the same specimen', () => {
    const root = mount();
    renderPreview(root, 'fresh', gen, 'compare', 'desktop');
    const tiles = root.querySelectorAll('.compare-tile');
    expect(tiles).toHaveLength(4);
    tiles.forEach((tile, i) => {
      const inner = tile.querySelector<HTMLElement>('.scaled-inner')!;
      expect(inner.style.width).toBe(`${DESIGN_WIDTH}px`);
      const sp = tile.querySelector<HTMLElement>('.sp-root')!;
      expect(sp.style.backgroundColor).toBe(
        rgb(roleHexes(candidates[i]).canvas),
      );
    });
  });

  it('switches between all four candidates and keeps the state', () => {
    const root = mount();
    renderPreview(root, 'fresh', gen, 'single', 'desktop');
    for (const i of [0, 1, 2, 3]) {
      pick(root, 'preview-pick', String(i));
      const sp = root.querySelector<HTMLElement>('.sp-root')!;
      const roles = roleHexes(candidates[i]);
      expect(sp.style.backgroundColor).toBe(rgb(roles.canvas));
      expect(
        root.querySelector<HTMLElement>('.sp-hero .sp-btn')!.style
          .backgroundColor,
      ).toBe(rgb(roles.primary));
      const r = hashState();
      expect(r.generator.selected).toBe(i);
      expect(r.generator.seed).toBe(gen.seed);
      expect(r.generator.settings).toEqual(gen.settings);
      expect(r.id).toBe('fresh');
      expect(r.mode).toBe('single');
    }
  });

  it('opens a compare tile at full size', () => {
    const root = mount();
    renderPreview(root, 'fresh', gen, 'compare', 'desktop');
    root.querySelectorAll<HTMLButtonElement>('.compare-open')[3].click();
    expect(root.querySelectorAll('.sp-root')).toHaveLength(1);
    expect(hashState().mode).toBe('single');
    expect(hashState().generator.selected).toBe(3);
  });

  it('shows the same specimen in a 390 px mobile frame', () => {
    const root = mount();
    renderPreview(root, 'fresh', gen, 'single', 'desktop');
    pick(root, 'preview-device', 'mobile');
    const viewport = root.querySelector<HTMLElement>('.preview-viewport')!;
    expect(viewport.style.width).toBe(`${MOBILE_WIDTH + 2 * MOBILE_BEZEL}px`);
    expect(hashState().device).toBe('mobile');
  });

  it('links back to the swatch view with the same state', () => {
    const root = mount();
    renderPreview(root, 'fresh', gen, 'single', 'desktop');
    pick(root, 'preview-pick', '2');
    const back = root.querySelector<HTMLAnchorElement>('.preview-head .back')!;
    expect(back.getAttribute('href')).toBe(
      detailHash('fresh', { ...gen, selected: 2 }),
    );
  });

  it('offers website views from the swatch view', async () => {
    const root = mount();
    renderDetail(root, 'fresh', gen);
    await new Promise((r) => setTimeout(r, 0));
    const links = [...root.querySelectorAll<HTMLAnchorElement>('.view-link')];
    expect(links.map((l) => l.getAttribute('href'))).toEqual([
      previewHash('fresh', gen, 'single'),
      previewHash('fresh', gen, 'compare'),
    ]);
  });

  it('asks for a seed before previewing', () => {
    const root = mount();
    renderPreview(root, 'fresh', { ...gen, seed: null }, 'compare', 'desktop');
    expect(root.querySelector('.sp-root')).toBeNull();
    expect(root.textContent).toContain('Generate variations first');
  });

  it('has no axe violations in either mode', async () => {
    for (const mode of ['compare', 'single'] as const) {
      const root = mount();
      renderPreview(root, 'fresh', gen, mode, 'desktop');
      const result = await axe.run(document.body, {
        rules: { 'color-contrast': { enabled: false } },
      });
      expect(result.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    }
  });
});
