import { aesthetics, families } from '../data/catalog';
import { activeFilterCount, filterCatalog } from '../catalog/search';
import { hueArcs } from '../model/hues';
import { getProfile } from '../model/profile';
import {
  chromaScale,
  contrastScale,
  lightnessScale,
  temperatureScale,
} from '../model/scales';
import type { Aesthetic } from '../model/types';
import { h } from './dom';
import {
  catalogState,
  detailHash,
  resetFilters,
  type FilterKey,
} from './state';
import { swatchStrip } from './components';

// Representative display colors for hue filter dots (not used for
// classification; see model/hues.ts for the arcs).
const hueDot: Record<string, string> = {
  red: '#d8433a',
  orange: '#e08a2c',
  yellow: '#e3c33a',
  green: '#4d9a52',
  cyan: '#2fa9b8',
  blue: '#3f6fd1',
  violet: '#8458c9',
  pink: '#d4558f',
};

interface Option {
  value: string;
  label: string;
  hint?: string;
  dot?: string;
}

const hueOptions: Option[] = [
  { value: 'neutral', label: 'Neutral', dot: '#9a9a9a' },
  ...hueArcs.map((a) => ({
    value: a.hue,
    label: a.label,
    dot: hueDot[a.hue],
  })),
];

const filterGroups: { key: FilterKey; legend: string; options: Option[] }[] = [
  {
    key: 'families',
    legend: 'Family',
    options: families.map((f) => ({ value: f.id, label: f.name })),
  },
  { key: 'temperature', legend: 'Temperature', options: temperatureScale },
  { key: 'chroma', legend: 'Chroma', options: chromaScale },
  { key: 'lightness', legend: 'Lightness', options: lightnessScale },
  { key: 'contrast', legend: 'Contrast', options: contrastScale },
  { key: 'hueFamily', legend: 'Hue family', options: hueOptions },
];

export function shortDescription(a: Aesthetic): string {
  const end = a.description.indexOf('. ');
  return end >= 0 ? a.description.slice(0, end + 1) : a.description;
}

function card(a: Aesthetic): HTMLElement {
  const p = getProfile(a.id);
  const family = families.find((f) => f.id === a.familyId);
  const titleId = `card-${a.id}`;
  return h(
    'article',
    { class: 'card', 'aria-labelledby': titleId },
    swatchStrip(a.palette, { size: 'card', label: a.name }),
    h(
      'div',
      { class: 'card-body' },
      h(
        'h3',
        { class: 'card-title', id: titleId },
        h('a', { href: detailHash(a.id), class: 'card-link' }, a.name),
      ),
      h('p', { class: 'card-desc' }, shortDescription(a)),
      h(
        'dl',
        { class: 'traits' },
        trait('Temperature', p.temperature.source),
        trait('Chroma', p.chroma.source),
        trait('Lightness', p.lightness.source),
        trait('Contrast', p.contrast.source),
        trait('Hues', p.hueFamily.source),
      ),
      h('p', { class: 'card-family' }, family?.name ?? ''),
    ),
  );
}

function trait(name: string, value: string): HTMLElement {
  return h('div', null, h('dt', null, name), h('dd', null, value));
}

export function renderCatalog(root: HTMLElement): void {
  const results = h('div', { class: 'results-body' });
  const count = h('p', {
    class: 'result-count',
    role: 'status',
    'aria-live': 'polite',
  });
  const clearButton = h(
    'button',
    { type: 'button', class: 'button-quiet', onclick: clearAll },
    'Clear filters',
  );
  const toggleCount = h('span', { class: 'toggle-count' });
  const panelId = 'filter-panel';
  const toggle = h(
    'button',
    {
      type: 'button',
      class: 'filters-toggle',
      'aria-expanded': 'false',
      'aria-controls': panelId,
      onclick: () => {
        const open = toggle.getAttribute('aria-expanded') !== 'true';
        toggle.setAttribute('aria-expanded', String(open));
        panel.classList.toggle('open', open);
      },
    },
    'Filters',
    toggleCount,
  );

  const search = h('input', {
    type: 'search',
    id: 'search',
    class: 'search-input',
    placeholder: 'Name, mood or characteristic',
    autocomplete: 'off',
    value: catalogState.text,
    oninput: () => {
      catalogState.text = search.value;
      update();
    },
  });

  const panel = h(
    'div',
    { id: panelId, class: 'filter-panel' },
    filterGroups.map((g) => filterFieldset(g, update)),
    clearButton,
  );

  root.replaceChildren(
    h(
      'div',
      { class: 'catalog-layout' },
      h(
        'aside',
        { class: 'filters', 'aria-label': 'Search and filters' },
        h('label', { for: 'search', class: 'field-label' }, 'Search'),
        search,
        toggle,
        panel,
      ),
      h(
        'section',
        { class: 'results', 'aria-label': 'Aesthetics' },
        count,
        results,
      ),
    ),
  );

  function clearAll() {
    resetFilters();
    for (const input of panel.querySelectorAll('input')) {
      input.checked = false;
    }
    update();
  }

  function update() {
    const shown = filterCatalog(catalogState);
    const active = activeFilterCount(catalogState.filters);
    count.textContent =
      shown.length === aesthetics.length
        ? `${aesthetics.length} aesthetics`
        : `${shown.length} of ${aesthetics.length} aesthetics`;
    toggleCount.textContent = active ? ` (${active})` : '';
    clearButton.hidden = active === 0;

    if (shown.length === 0) {
      results.replaceChildren(
        h(
          'div',
          { class: 'empty' },
          h('p', null, 'No aesthetics match this search and these filters.'),
          h(
            'p',
            null,
            'Remove a filter or shorten the search. Filters in the same ' +
              'group widen the results; filters in different groups ' +
              'narrow them.',
          ),
        ),
      );
      return;
    }
    results.replaceChildren(
      ...families
        .map((f) => {
          const items = shown.filter((a) => a.familyId === f.id);
          if (!items.length) return null;
          const headingId = `family-${f.id}`;
          return h(
            'section',
            { class: 'family', 'aria-labelledby': headingId },
            h('h2', { id: headingId }, f.name),
            h('div', { class: 'grid' }, items.map(card)),
          );
        })
        .filter((x): x is HTMLElement => x !== null),
    );
  }

  update();
}

function filterFieldset(
  g: (typeof filterGroups)[number],
  onChange: () => void,
): HTMLElement {
  const selected = catalogState.filters[g.key] as string[];
  return h(
    'fieldset',
    { class: 'filter-group' },
    h('legend', null, g.legend),
    h(
      'div',
      { class: 'chips' },
      g.options.map((o) => {
        const input = h('input', {
          type: 'checkbox',
          value: o.value,
          checked: selected.includes(o.value),
          onchange: () => {
            const list = catalogState.filters[g.key] as string[];
            const next = input.checked
              ? [...list, o.value]
              : list.filter((v) => v !== o.value);
            (catalogState.filters[g.key] as string[]) = next;
            onChange();
          },
        });
        return h(
          'label',
          { class: 'chip' },
          input,
          o.dot
            ? h('span', {
                class: 'chip-dot',
                style: { background: o.dot },
                'aria-hidden': 'true',
              })
            : null,
          h('span', { class: 'chip-label' }, o.label),
          o.hint ? h('span', { class: 'chip-hint' }, o.hint) : null,
        );
      }),
    ),
  );
}
