// An abstract composition preview: canvas, a surface panel, foreground
// text lines, and primary, secondary and accent marks, sized roughly by
// the role weights. It shows how a palette might be used without
// becoming an application preview (out of scope).

import { roleHex, type Palette } from '../generator/types';
import { h } from './dom';

export function compositionPreview(p: Palette): HTMLElement {
  const c = (r: Parameters<typeof roleHex>[1]) => roleHex(p, r);
  return h(
    'span',
    {
      class: 'comp',
      style: { background: c('canvas') },
      'aria-hidden': 'true',
    },
    h(
      'span',
      { class: 'comp-surface', style: { background: c('surface') } },
      h('span', { class: 'comp-line', style: { background: c('foreground') } }),
      h('span', {
        class: 'comp-line comp-line-short',
        style: { background: c('foreground') },
      }),
      h(
        'span',
        { class: 'comp-row' },
        h('span', {
          class: 'comp-primary',
          style: { background: c('primary') },
        }),
        h('span', {
          class: 'comp-secondary',
          style: { background: c('secondary') },
        }),
        h('span', { class: 'comp-accent', style: { background: c('accent') } }),
      ),
    ),
    h('span', { class: 'comp-title', style: { background: c('foreground') } }),
  );
}
