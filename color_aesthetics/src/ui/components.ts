import type { ConformanceStatus, Swatch } from '../generator/types';
import { copyText, h, inkFor, sr } from './dom';

/** A row of swatches; each is a button that copies its hex value. */
export function swatchStrip(
  hexes: string[],
  opts: { size: 'card' | 'mini'; label: string; weights?: number[] },
): HTMLElement {
  return h(
    'div',
    {
      class: `strip strip-${opts.size}`,
      role: 'group',
      'aria-label': `${opts.label} palette`,
    },
    hexes.map((hex, i) =>
      h(
        'button',
        {
          type: 'button',
          class: 'strip-swatch',
          style: {
            background: hex,
            color: inkFor(hex),
            flexGrow: String(opts.weights?.[i] ?? 1),
          },
          'aria-label': `Copy ${hex}`,
          title: `Copy ${hex}`,
          onclick: (e: Event) => {
            e.stopPropagation();
            void copyText(hex);
          },
        },
        h('span', { class: 'strip-hex', 'aria-hidden': 'true' }, hex),
      ),
    ),
  );
}

/** A large swatch tile with visible hex and a copy button. */
export function swatchTile(
  hex: string,
  extra?: { role?: string; detail?: (string | Node)[] },
): HTMLElement {
  return h(
    'div',
    { class: 'tile' },
    h('div', {
      class: 'tile-color',
      style: { background: hex },
      'aria-hidden': 'true',
    }),
    h(
      'div',
      { class: 'tile-meta' },
      extra?.role ? h('span', { class: 'tile-role' }, extra.role) : null,
      h(
        'button',
        {
          type: 'button',
          class: 'tile-copy',
          onclick: () => void copyText(hex),
        },
        h('span', { class: 'hex' }, hex),
        sr(' (copy)'),
        h('span', { class: 'copy-icon', 'aria-hidden': 'true' }, copyIcon()),
      ),
      extra?.detail?.length
        ? h('span', { class: 'tile-detail' }, extra.detail)
        : null,
    ),
  );
}

function copyIcon(): SVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  const r1 = document.createElementNS(ns, 'rect');
  for (const [k, v] of Object.entries({
    x: '5',
    y: '5',
    width: '9',
    height: '9',
    rx: '1.5',
  }))
    r1.setAttribute(k, v);
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', 'M3 11V3.5A1.5 1.5 0 0 1 4.5 2H11');
  for (const el of [r1, p]) {
    el.setAttribute('fill', 'none');
    el.setAttribute('stroke', 'currentColor');
    el.setAttribute('stroke-width', '1.4');
  }
  svg.append(r1, p);
  return svg;
}

const statusText: Record<ConformanceStatus, [string, string]> = {
  match: ['✓', 'Matches target'],
  'in-profile': ['≈', 'Within profile'],
  off: ['✕', 'Outside profile'],
  unmeasured: ['–', 'Not measured'],
};

export function statusBadge(
  status: ConformanceStatus,
  label = statusText[status][1],
): HTMLElement {
  const icon = statusText[status][0];
  return h(
    'span',
    { class: `status status-${status}` },
    h('span', { class: 'status-icon', 'aria-hidden': 'true' }, icon),
    label,
  );
}

export function formatOklch(s: Swatch['oklch']): string {
  return (
    `oklch(${(s.l * 100).toFixed(1)}% ${s.c.toFixed(3)} ` + `${s.h.toFixed(0)})`
  );
}

export function formatOkhsl(s: Swatch['okhsl']): string {
  return (
    `okhsl(${s.h.toFixed(0)} ${(s.s * 100).toFixed(0)}% ` +
    `${(s.l * 100).toFixed(0)}%)`
  );
}
