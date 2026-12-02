// @vitest-environment jsdom
//
// The website specimen: role application, constant structure,
// determinism and readable text, over the review's evaluation dataset
// (28 aesthetics × seeds eval-1 and eval-2 × 4 candidates).

import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../src/color/space';
import { aesthetics } from '../src/data/catalog';
import { generateCandidates } from '../src/generator/generate';
import { defaultSettings, roleHexes } from '../src/generator/types';
import { getGenerationProfile } from '../src/model/profile';
import type { PaletteRole } from '../src/model/types';
import { renderSpecimen } from '../src/ui/specimen';
import {
  specimenTokens,
  TEXT_MIN,
  type TokenName,
} from '../src/ui/specimenTokens';

const ROLES: PaletteRole[] = [
  'canvas',
  'surface',
  'foreground',
  'primary',
  'secondary',
  'accent',
];
const palettes = aesthetics.flatMap((a) =>
  ['eval-1', 'eval-2'].flatMap((seed) =>
    generateCandidates(getGenerationProfile(a.id), defaultSettings, seed).map(
      (c) => ({ id: a.id, roles: roleHexes(c) }),
    ),
  ),
);

/** CSS rgb() string for a hex, as jsdom reports inline colors. */
const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};

/** The structure without colors: tags, classes and text. */
function skeleton(el: Element): string {
  const clone = el.cloneNode(true) as Element;
  for (const e of [clone, ...clone.querySelectorAll('*')]) {
    for (const attr of ['style', 'data-bg', 'data-fg', 'data-border']) {
      e.removeAttribute(attr);
    }
    e.removeAttribute('data-deco');
    e.removeAttribute('data-hover');
  }
  return clone.outerHTML.replace(/style="[^"]*"/g, '');
}

function ownText(el: Element): string {
  return [...el.childNodes]
    .filter((n) => n.nodeType === 3)
    .map((n) => n.textContent ?? '')
    .join('')
    .trim();
}

function backgroundToken(el: Element): TokenName {
  const owner = el.closest('[data-bg]');
  if (!owner) throw new Error('No background found');
  return owner.getAttribute('data-bg') as TokenName;
}

describe('website specimen', () => {
  it('uses the six palette roles unchanged', () => {
    for (const { roles } of palettes) {
      const t = specimenTokens(roles);
      for (const r of ROLES) expect(t.colors[r]).toBe(roles[r]);
    }
  });

  it('applies each role to its documented elements', () => {
    const { roles } = palettes[0];
    const root = renderSpecimen(roles);
    const bg = (sel: string) =>
      root.querySelector<HTMLElement>(sel)!.getAttribute('data-bg');
    const fg = (sel: string) =>
      root.querySelector<HTMLElement>(sel)!.getAttribute('data-fg');
    expect(root.getAttribute('data-bg')).toBe('canvas');
    expect(bg('.sp-header')).toBe('canvas');
    expect(bg('.sp-hero')).toBe('canvas');
    expect(bg('.sp-card')).toBe('surface');
    expect(bg('.sp-panel')).toBe('surface');
    expect(bg('.sp-band')).toBe('surface');
    expect(bg('.sp-footer')).toBe('surface');
    expect(fg('.sp-h1')).toBe('foreground');
    expect(fg('.sp-h2')).toBe('foreground');
    expect(bg('.sp-hero .sp-btn')).toBe('primary');
    expect(bg('.sp-hero .sp-actions .sp-btn:nth-child(2)')).toBe('secondary');
    expect(bg('.sp-cta')).toBe('primary');
    expect(bg('.sp-icon-tile')).toBe('secondary');
    expect(bg('.sp-badge')).toBe('accent');
    expect(
      root.querySelector('.sp-list-item .sp-icon')!.getAttribute('data-fg'),
    ).toBe('accent');

    // Inline colors equal the palette hex exactly.
    for (const r of ROLES) {
      const withBg = root.querySelectorAll<HTMLElement>(`[data-bg="${r}"]`);
      const withFg = root.querySelectorAll<HTMLElement>(`[data-fg="${r}"]`);
      expect(withBg.length + withFg.length).toBeGreaterThan(0);
      for (const e of withBg)
        expect(e.style.backgroundColor).toBe(rgb(roles[r]));
      for (const e of withFg) expect(e.style.color).toBe(rgb(roles[r]));
    }
  });

  it('keeps content, structure and classes identical across palettes', () => {
    const reference = skeleton(renderSpecimen(palettes[0].roles));
    for (const { roles } of palettes.slice(1)) {
      expect(skeleton(renderSpecimen(roles))).toBe(reference);
    }
  });

  it('renders the same palette identically every time', () => {
    for (const { roles } of palettes.slice(0, 20)) {
      expect(renderSpecimen(roles).outerHTML).toBe(
        renderSpecimen(roles).outerHTML,
      );
    }
    expect(renderSpecimen(palettes[0].roles).outerHTML).not.toBe(
      renderSpecimen(palettes[1].roles).outerHTML,
    );
  });

  it('keeps every text element readable (4.5:1) on its background', () => {
    let checked = 0;
    for (const { id, roles } of palettes) {
      const t = specimenTokens(roles);
      const root = renderSpecimen(roles);
      for (const el of root.querySelectorAll('[data-fg]')) {
        if (!ownText(el)) continue;
        const fg = el.getAttribute('data-fg') as TokenName;
        const bg = backgroundToken(el);
        const ratio = contrastRatio(t.colors[fg], t.colors[bg]);
        if (ratio < TEXT_MIN) {
          throw new Error(
            `${id}: "${ownText(el)}" ${fg} on ${bg} is ${ratio.toFixed(2)}:1`,
          );
        }
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(224 * 40);
  });

  it('keeps buttons and links readable, including hover', () => {
    for (const { roles } of palettes) {
      const t = specimenTokens(roles);
      const root = renderSpecimen(roles);
      for (const el of root.querySelectorAll('a[data-fg]')) {
        const fg = el.getAttribute('data-fg') as TokenName;
        const bg = backgroundToken(el);
        expect(
          contrastRatio(t.colors[fg], t.colors[bg]),
        ).toBeGreaterThanOrEqual(TEXT_MIN);
        const hover = el.getAttribute('data-hover') as TokenName | null;
        if (hover) {
          expect(
            contrastRatio(t.colors[fg], t.colors[hover]),
          ).toBeGreaterThanOrEqual(TEXT_MIN);
        }
      }
    }
  });

  it('documents every derived value and flags fallbacks honestly', () => {
    for (const { roles } of palettes) {
      const t = specimenTokens(roles);
      expect(t.derivations.map((d) => d.token).sort()).toEqual(
        [
          'border',
          'link',
          'mutedText',
          'onAccent',
          'onPrimary',
          'onSecondary',
          'primaryHover',
          'secondaryHover',
        ].sort(),
      );
      for (const d of t.derivations) {
        expect(d.rule.length).toBeGreaterThan(20);
        if (d.token.startsWith('on')) {
          const role = d.token.slice(2).toLowerCase() as PaletteRole;
          const paletteBest = Math.max(
            ...[roles.foreground, roles.canvas, roles.surface].map((x) =>
              contrastRatio(x, roles[role]),
            ),
          );
          expect(d.fallback).toBe(paletteBest < TEXT_MIN);
          if (!d.fallback) {
            expect([roles.foreground, roles.canvas, roles.surface]).toContain(
              d.value,
            );
          }
        }
      }
    }
  });

  it('is hidden from assistive technology and has no focusable links', () => {
    const root = renderSpecimen(palettes[0].roles);
    expect(root.getAttribute('aria-hidden')).toBe('true');
    for (const a of root.querySelectorAll('a')) {
      expect(a.hasAttribute('href')).toBe(false);
    }
  });
});
