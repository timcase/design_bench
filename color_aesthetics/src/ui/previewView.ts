// Website preview page: shows generated palettes in the website
// specimen. Two modes:
//   compare  all four candidates side by side, each rendered at a fixed
//            design width and scaled uniformly to fit its tile
//   single   one candidate at full size, in a desktop (full width) or
//            mobile (390 px) frame
// The aesthetic, seed, settings, selected candidate, mode and device all
// live in the URL (see state.ts), so links reproduce the view exactly.

import { getAesthetic } from '../data/catalog';
import { generateCandidates } from '../generator/generate';
import { roleHexes, type Palette } from '../generator/types';
import { getGenerationProfile } from '../model/profile';
import type { PaletteRole } from '../model/types';
import { h, sr } from './dom';
import { renderSpecimen } from './specimen';
import { specimenTokens } from './specimenTokens';
import {
  detailHash,
  previewHash,
  replaceHash,
  type GeneratorState,
  type PreviewDevice,
  type PreviewMode,
} from './state';

const fallbackRole = (d: { token: string }) => d.token.slice(2).toLowerCase();

/** Width at which compare tiles render before uniform scaling. */
export const DESIGN_WIDTH = 1280;
/** Mobile frame width (content), and the frame's border width. */
export const MOBILE_WIDTH = 390;
export const MOBILE_BEZEL = 8;

const ROLE_ORDER: PaletteRole[] = [
  'canvas',
  'surface',
  'foreground',
  'primary',
  'secondary',
  'accent',
];

export function renderPreview(
  root: HTMLElement,
  id: string,
  gen: GeneratorState,
  initialMode: PreviewMode,
  initialDevice: PreviewDevice,
): void {
  const a = getAesthetic(id);
  if (!a) {
    root.replaceChildren(
      h(
        'div',
        { class: 'not-found' },
        h('h1', null, 'Aesthetic not found'),
        h('a', { href: '#/', class: 'back' }, 'Back to all aesthetics'),
      ),
    );
    return;
  }
  if (!gen.seed) {
    root.replaceChildren(
      h(
        'div',
        { class: 'not-found' },
        h('h1', null, `${a.name}: website preview`),
        h(
          'p',
          null,
          'Generate variations first; the preview shows the palettes from ' +
            'a seed.',
        ),
        h('a', { href: detailHash(a.id), class: 'back' }, 'Go to variations'),
      ),
    );
    return;
  }

  const candidates = generateCandidates(
    getGenerationProfile(a.id),
    gen.settings,
    gen.seed,
  );
  const state = {
    selected: Math.min(gen.selected, candidates.length - 1),
    mode: initialMode,
    device: initialDevice,
  };
  const genState = (): GeneratorState => ({
    settings: gen.settings,
    seed: gen.seed,
    selected: state.selected,
  });

  const bar = h('div', { class: 'preview-bar' });
  const stage = h('div', { class: 'preview-stage' });
  const status = h('p', { class: 'sr-only', role: 'status' });

  root.replaceChildren(
    h(
      'article',
      { class: 'preview', 'aria-labelledby': 'preview-title' },
      bar,
      status,
      stage,
    ),
  );

  function update(focusSelector?: string) {
    replaceHash(previewHash(a!.id, genState(), state.mode, state.device));
    renderBar();
    renderStage();
    if (focusSelector) bar.querySelector<HTMLElement>(focusSelector)?.focus();
  }

  function radios<T extends string>(
    name: string,
    legend: string,
    options: { value: T; label: string | Node[] }[],
    current: T,
    onPick: (v: T) => void,
  ): HTMLElement {
    return h(
      'fieldset',
      { class: 'preview-group' },
      h('legend', null, legend),
      h(
        'div',
        { class: 'pills' },
        options.map((o) =>
          h(
            'label',
            { class: 'pill' },
            h('input', {
              type: 'radio',
              name,
              value: o.value,
              checked: current === o.value,
              onchange: () => {
                onPick(o.value);
                update(`input[name="${name}"][value="${o.value}"]`);
              },
            }),
            h('span', { class: 'pill-label' }, o.label),
          ),
        ),
      ),
    );
  }

  function miniStrip(p: Palette): HTMLElement {
    const r = roleHexes(p);
    return h(
      'span',
      { class: 'mini-strip', 'aria-hidden': 'true' },
      ROLE_ORDER.map((role) => h('span', { style: { background: r[role] } })),
    );
  }

  function renderBar() {
    bar.replaceChildren(
      h(
        'div',
        { class: 'preview-head' },
        h(
          'a',
          { href: detailHash(a!.id, genState()), class: 'back' },
          h('span', { class: 'back-arrow', 'aria-hidden': 'true' }, '‹'),
          'Swatch view',
        ),
        h(
          'h1',
          { id: 'preview-title', class: 'preview-title', tabindex: '-1' },
          `${a!.name}: website preview`,
        ),
        h(
          'p',
          { class: 'preview-sub' },
          `Seed ${gen.seed}. Same page for every palette; only the colors ` +
            'change.',
        ),
      ),
      h(
        'div',
        { class: 'preview-controls' },
        radios<PreviewMode>(
          'preview-mode',
          'View',
          [
            { value: 'compare', label: 'Compare all four' },
            { value: 'single', label: 'Single palette' },
          ],
          state.mode,
          (v) => (state.mode = v),
        ),
        radios<string>(
          'preview-pick',
          'Variation',
          candidates.map((c, i) => ({
            value: String(i),
            label: [miniStrip(c), document.createTextNode(` ${i + 1}`)],
          })),
          String(state.selected),
          (v) => {
            state.selected = Number(v);
            if (state.mode === 'compare') state.mode = 'single';
          },
        ),
        state.mode === 'single'
          ? radios<PreviewDevice>(
              'preview-device',
              'Device',
              [
                { value: 'desktop', label: 'Desktop' },
                { value: 'mobile', label: 'Mobile' },
              ],
              state.device,
              (v) => (state.device = v),
            )
          : null,
      ),
    );
  }

  function describe(p: Palette, i: number): string {
    const r = roleHexes(p);
    const t = specimenTokens(r);
    const fallbacks = t.derivations.filter((d) => d.fallback);
    return (
      `Variation ${i + 1} as a website. ` +
      ROLE_ORDER.map((role) => `${role} ${r[role]}`).join(', ') +
      '.' +
      (fallbacks.length
        ? ` Text on ${fallbacks.map(fallbackRole).join(', ')} uses ` +
          'black or white because no palette color is readable there.'
        : '')
    );
  }

  function renderStage() {
    if (state.mode === 'compare') {
      stage.replaceChildren(
        h(
          'div',
          { class: 'preview-compare' },
          candidates.map((p, i) => {
            const frame = h(
              'div',
              { class: 'scaled' },
              h(
                'div',
                {
                  class: 'scaled-inner',
                  style: { width: `${DESIGN_WIDTH}px` },
                },
                renderSpecimen(roleHexes(p)),
              ),
            );
            return h(
              'figure',
              {
                class:
                  i === state.selected
                    ? 'compare-tile selected'
                    : 'compare-tile',
              },
              h(
                'figcaption',
                { class: 'compare-cap' },
                h('span', { class: 'compare-name' }, `Variation ${i + 1}`),
                miniStrip(p),
                h(
                  'button',
                  {
                    type: 'button',
                    class: 'button-quiet compare-open',
                    onclick: () => {
                      state.selected = i;
                      state.mode = 'single';
                      update('#preview-title');
                    },
                  },
                  'Open full size',
                  sr(` (variation ${i + 1})`),
                ),
              ),
              sr(describe(p, i)),
              frame,
            );
          }),
        ),
      );
      fitScaled(stage);
      status.textContent = 'Showing all four variations.';
    } else {
      const p = candidates[state.selected];
      const r = roleHexes(p);
      const t = specimenTokens(r);
      stage.replaceChildren(
        h(
          'div',
          { class: `preview-frame device-${state.device}` },
          sr(describe(p, state.selected)),
          h(
            'div',
            {
              class: 'preview-viewport',
              style:
                state.device === 'mobile'
                  ? { width: `${MOBILE_WIDTH + 2 * MOBILE_BEZEL}px` }
                  : undefined,
            },
            renderSpecimen(r),
          ),
        ),
        h(
          'details',
          { class: 'preview-mapping' },
          h('summary', null, 'How colors are applied'),
          h(
            'table',
            { class: 'conf-table' },
            h(
              'thead',
              null,
              h(
                'tr',
                null,
                h('th', { scope: 'col' }, 'Token'),
                h('th', { scope: 'col' }, 'Color'),
                h('th', { scope: 'col' }, 'Source'),
              ),
            ),
            h(
              'tbody',
              null,
              ROLE_ORDER.map((role) =>
                h(
                  'tr',
                  null,
                  h('th', { scope: 'row' }, role),
                  h('td', { class: 'hex' }, r[role]),
                  h('td', null, 'Palette role, unchanged'),
                ),
              ),
              t.derivations.map((d) =>
                h(
                  'tr',
                  null,
                  h('th', { scope: 'row' }, d.token),
                  h('td', { class: 'hex' }, d.value),
                  h(
                    'td',
                    null,
                    d.rule,
                    d.fallback ? h('strong', null, ' Fallback used.') : null,
                  ),
                ),
              ),
            ),
          ),
        ),
      );
      const n = state.selected + 1;
      status.textContent = `Showing variation ${n} on ${state.device}.`;
    }
  }

  renderBar();
  renderStage();
}

/**
 * Scales each compare tile's specimen uniformly (same factor on both
 * axes) to the tile width, and sizes the tile to the scaled height, so
 * proportions are never distorted.
 */
function fitScaled(stage: HTMLElement): void {
  const tiles = [...stage.querySelectorAll<HTMLElement>('.scaled')];
  const fit = () => {
    for (const outer of tiles) {
      const inner = outer.firstElementChild as HTMLElement | null;
      if (!inner || outer.clientWidth === 0) continue;
      const scale = outer.clientWidth / DESIGN_WIDTH;
      inner.style.transform = `scale(${scale})`;
      outer.style.height = `${inner.offsetHeight * scale}px`;
      outer.dataset.scale = String(scale);
    }
  };
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(fit);
  } else {
    setTimeout(fit, 0);
  }
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(fit);
    for (const t of tiles) ro.observe(t);
  }
}
