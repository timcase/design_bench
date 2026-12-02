// A realistic single-page marketing site used to judge palettes in
// context. Content, type, spacing, layout and radii are fixed; only the
// colors change. Colors come from specimenTokens(): the six palette
// roles unchanged, plus documented derived values.
//
// Role mapping:
//   canvas      page background (header, hero, features, testimonial)
//   surface     cards, the hero panel, the secondary content band, footer
//   foreground  primary text
//   primary     main buttons, the logo mark, progress fills, CTA band
//   secondary   secondary buttons, feature icon tiles, avatar
//   accent      badges, check marks, small decorative details
//
// Every colored element records its tokens in data-bg / data-fg /
// data-deco attributes so tests can verify the mapping and readability.

import type { PaletteRole } from '../model/types';
import { h } from './dom';
import {
  specimenTokens,
  type SpecimenTokens,
  type TokenName,
} from './specimenTokens';

interface Paint {
  bg?: TokenName;
  fg?: TokenName;
  border?: TokenName;
  /** Non-text decoration color (underlines, strokes, dots). */
  deco?: TokenName;
  hover?: TokenName;
}

type Child = Node | string | null;

export function renderSpecimen(
  roles: Record<PaletteRole, string>,
  options: Record<string, never> = {},
): HTMLElement {
  const t: SpecimenTokens = specimenTokens(roles);
  const c = t.colors;

  const paint = <E extends HTMLElement | SVGElement>(el: E, p: Paint): E => {
    const style = (el as HTMLElement).style;
    if (p.bg) {
      style.backgroundColor = c[p.bg];
      el.setAttribute('data-bg', p.bg);
    }
    if (p.fg) {
      style.color = c[p.fg];
      el.setAttribute('data-fg', p.fg);
    }
    if (p.border) {
      style.borderColor = c[p.border];
      el.setAttribute('data-border', p.border);
    }
    if (p.deco) {
      style.setProperty('--sp-deco', c[p.deco]);
      el.setAttribute('data-deco', p.deco);
    }
    if (p.hover) {
      style.setProperty('--sp-hover', c[p.hover]);
      el.setAttribute('data-hover', p.hover);
    }
    return el;
  };
  const el = (
    tag: keyof HTMLElementTagNameMap,
    cls: string,
    p: Paint,
    ...kids: (Child | Child[])[]
  ) => paint(h(tag, { class: cls }, ...kids), p);

  const link = (text: string, cls = 'sp-link') =>
    el('a', cls, { fg: 'link', deco: 'primary' }, text);
  const btn = (text: string, kind: 'primary' | 'secondary' | 'inverse') =>
    kind === 'primary'
      ? el(
          'a',
          'sp-btn',
          { bg: 'primary', fg: 'onPrimary', hover: 'primaryHover' },
          text,
        )
      : kind === 'secondary'
        ? el(
            'a',
            'sp-btn',
            { bg: 'secondary', fg: 'onSecondary', hover: 'secondaryHover' },
            text,
          )
        : el(
            'a',
            'sp-btn',
            { bg: 'canvas', fg: 'foreground', hover: 'surface' },
            text,
          );
  const badge = (text: string) =>
    el('span', 'sp-badge', { bg: 'accent', fg: 'onAccent' }, text);
  const icon = (path: string) => {
    const span = h('span', { class: 'sp-icon', 'aria-hidden': 'true' });
    span.innerHTML =
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" ' +
      'stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
      `stroke-linejoin="round">${path}</svg>`;
    return span;
  };
  const check = () =>
    paint(icon('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), { fg: 'accent' });

  // Header
  const header = el(
    'header',
    'sp-header',
    { bg: 'canvas', border: 'border' },
    h(
      'div',
      { class: 'sp-wrap sp-header-inner' },
      h(
        'a',
        { class: 'sp-logo' },
        el('span', 'sp-logo-mark', { bg: 'primary' }),
        el('span', 'sp-logo-word', { fg: 'foreground' }, 'Plotline'),
      ),
      h(
        'nav',
        { class: 'sp-nav', 'aria-label': 'Specimen navigation' },
        ['Product', 'Solutions', 'Pricing', 'Resources'].map((n) =>
          el('a', 'sp-nav-link', { fg: 'foreground' }, n),
        ),
      ),
      h(
        'div',
        { class: 'sp-header-actions' },
        el('a', 'sp-nav-link sp-signin', { fg: 'foreground' }, 'Sign in'),
        btn('Start free trial', 'primary'),
        paint(
          h(
            'span',
            { class: 'sp-menu', 'aria-hidden': 'true' },
            h('span'),
            h('span'),
            h('span'),
          ),
          { deco: 'foreground' },
        ),
      ),
    ),
  );

  // Hero
  const progress = (name: string, value: number, fill: TokenName) =>
    h(
      'div',
      { class: 'sp-task' },
      h(
        'div',
        { class: 'sp-task-row' },
        el('span', 'sp-task-name', { fg: 'foreground' }, name),
        el('span', 'sp-task-value', { fg: 'mutedText' }, `${value}%`),
      ),
      el(
        'div',
        'sp-track',
        { bg: 'border' },
        paint(h('div', { class: 'sp-fill', style: { width: `${value}%` } }), {
          bg: fill,
        }),
      ),
    );
  const hero = el(
    'section',
    'sp-hero',
    { bg: 'canvas' },
    h(
      'div',
      { class: 'sp-wrap sp-hero-grid' },
      h(
        'div',
        { class: 'sp-hero-copy' },
        badge('New: shared timelines'),
        el(
          'h1',
          'sp-h1',
          { fg: 'foreground' },
          'Plan the work. Keep everyone in the loop.',
        ),
        el(
          'p',
          'sp-lede',
          { fg: 'mutedText' },
          'Plotline brings tasks, timelines and updates into one calm ' +
            'workspace, so small teams spend less time chasing status and ' +
            'more time shipping.',
        ),
        h(
          'div',
          { class: 'sp-actions' },
          btn('Start free trial', 'primary'),
          btn('Book a demo', 'secondary'),
        ),
        el(
          'p',
          'sp-fine',
          { fg: 'mutedText' },
          'Free for 14 days. No credit card required.',
        ),
      ),
      el(
        'div',
        'sp-panel',
        { bg: 'surface', border: 'border' },
        h(
          'div',
          { class: 'sp-panel-head' },
          el('span', 'sp-panel-title', { fg: 'foreground' }, 'This week'),
          badge('On track'),
        ),
        progress('Website refresh', 72, 'primary'),
        progress('Customer interviews', 45, 'secondary'),
        progress('Q3 planning', 88, 'accent'),
        h(
          'div',
          { class: 'sp-panel-foot' },
          el(
            'span',
            'sp-avatar sp-avatar-sm',
            { bg: 'secondary', fg: 'onSecondary' },
            'JL',
          ),
          el(
            'span',
            'sp-avatar sp-avatar-sm',
            { bg: 'primary', fg: 'onPrimary' },
            'AR',
          ),
          el(
            'span',
            'sp-avatar sp-avatar-sm',
            { bg: 'accent', fg: 'onAccent' },
            'MK',
          ),
          el(
            'span',
            'sp-panel-note',
            { fg: 'mutedText' },
            '3 people updated today',
          ),
        ),
      ),
    ),
  );

  // Features
  const feature = (glyph: string, title: string, body: string) =>
    el(
      'article',
      'sp-card',
      { bg: 'surface', border: 'border' },
      paint(h('span', { class: 'sp-icon-tile' }, icon(glyph)), {
        bg: 'secondary',
        fg: 'onSecondary',
      }),
      el('h3', 'sp-h3', { fg: 'foreground' }, title),
      el('p', 'sp-body', { fg: 'mutedText' }, body),
      link('Learn more'),
    );
  const features = el(
    'section',
    'sp-section',
    { bg: 'canvas' },
    h(
      'div',
      { class: 'sp-wrap' },
      h(
        'div',
        { class: 'sp-section-head' },
        el('p', 'sp-eyebrow', { fg: 'mutedText' }, 'Why teams switch'),
        el(
          'h2',
          'sp-h2',
          { fg: 'foreground' },
          'Everything your team needs to stay aligned',
        ),
      ),
      h(
        'div',
        { class: 'sp-cards' },
        feature(
          '<rect x="3" y="5" width="18" height="15" rx="2"/>' +
            '<path d="M3 10h18M8 3v4M16 3v4"/>',
          'Shared timelines',
          'See every project on one timeline and spot conflicts before ' +
            'they become delays.',
        ),
        feature(
          '<path d="M4 12h4l3 7 4-14 3 7h2"/>',
          'Status without meetings',
          'Short written updates replace the weekly status call. Everyone ' +
            'reads them when it suits them.',
        ),
        feature(
          '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
          'Reports in one click',
          'Turn progress into a clear summary for clients and leadership ' +
            'without building slides.',
        ),
      ),
    ),
  );

  // Secondary content band
  const band = el(
    'section',
    'sp-section sp-band',
    { bg: 'surface', border: 'border' },
    h(
      'div',
      { class: 'sp-wrap sp-band-grid' },
      h(
        'div',
        null,
        el(
          'h2',
          'sp-h2',
          { fg: 'foreground' },
          'Built for teams of five to fifty',
        ),
        el(
          'p',
          'sp-body',
          { fg: 'mutedText' },
          'Plotline stays simple as you grow. Set up a workspace in an ' +
            'afternoon and add structure only when you need it.',
        ),
        h(
          'ul',
          { class: 'sp-list' },
          [
            'Templates for recurring projects',
            'Permissions for clients and contractors',
            'Integrations with the tools you already use',
          ].map((item) =>
            h(
              'li',
              { class: 'sp-list-item' },
              check(),
              el('span', '', { fg: 'foreground' }, item),
            ),
          ),
        ),
        link('Compare plans'),
      ),
      h(
        'div',
        { class: 'sp-stats' },
        el(
          'div',
          'sp-stat',
          { bg: 'canvas', border: 'border' },
          el('span', 'sp-stat-value', { fg: 'link' }, '38%'),
          el(
            'span',
            'sp-stat-label',
            { fg: 'mutedText' },
            'less time in status meetings',
          ),
        ),
        el(
          'div',
          'sp-stat',
          { bg: 'canvas', border: 'border' },
          el('span', 'sp-stat-value', { fg: 'link' }, '2,400+'),
          el(
            'span',
            'sp-stat-label',
            { fg: 'mutedText' },
            'teams plan with Plotline',
          ),
        ),
      ),
    ),
  );

  // Testimonial
  const testimonial = el(
    'section',
    'sp-section',
    { bg: 'canvas' },
    h(
      'div',
      { class: 'sp-wrap sp-quote-wrap' },
      paint(
        icon(
          '<path d="M10 7H6a2 2 0 0 0-2 2v4h5v5H4' +
            'M20 7h-4a2 2 0 0 0-2 2v4h5v5h-5"/>',
        ),
        { fg: 'accent' },
      ),
      el(
        'blockquote',
        'sp-quote',
        { fg: 'foreground' },
        'We replaced three tools and a weekly meeting with Plotline. ' +
          'Everyone finally knows what is happening without asking.',
      ),
      h(
        'div',
        { class: 'sp-person' },
        el('span', 'sp-avatar', { bg: 'secondary', fg: 'onSecondary' }, 'MO'),
        h(
          'div',
          null,
          el('div', 'sp-person-name', { fg: 'foreground' }, 'Maya Okafor'),
          el(
            'div',
            'sp-person-role',
            { fg: 'mutedText' },
            'Operations Lead, Brightwell Studio',
          ),
        ),
      ),
      h(
        'div',
        { class: 'sp-logos' },
        ['Northfield', 'Kestrel & Co', 'Lumen Labs', 'Harbor', 'Osprey'].map(
          (n) => el('span', 'sp-logo-text', { fg: 'mutedText' }, n),
        ),
      ),
    ),
  );

  // Final call to action
  const cta = el(
    'section',
    'sp-cta',
    { bg: 'primary' },
    h(
      'div',
      { class: 'sp-wrap sp-cta-inner' },
      el('h2', 'sp-h2', { fg: 'onPrimary' }, 'Start planning in minutes'),
      el(
        'p',
        'sp-body sp-cta-body',
        { fg: 'onPrimary' },
        'Invite your team, import your projects and see the whole week ' +
          'at a glance.',
      ),
      h(
        'div',
        { class: 'sp-actions sp-actions-center' },
        btn('Start free trial', 'inverse'),
        el(
          'a',
          'sp-link sp-cta-link',
          { fg: 'onPrimary', deco: 'onPrimary' },
          'Talk to sales',
        ),
      ),
    ),
  );

  // Footer
  const col = (title: string, items: string[]) =>
    h(
      'div',
      { class: 'sp-foot-col' },
      el('div', 'sp-foot-title', { fg: 'foreground' }, title),
      items.map((i) => el('a', 'sp-foot-link', { fg: 'mutedText' }, i)),
    );
  const footer = el(
    'footer',
    'sp-footer',
    { bg: 'surface', border: 'border' },
    h(
      'div',
      { class: 'sp-wrap sp-foot-grid' },
      h(
        'div',
        { class: 'sp-foot-brand' },
        h(
          'span',
          { class: 'sp-logo' },
          el('span', 'sp-logo-mark', { bg: 'primary' }),
          el('span', 'sp-logo-word', { fg: 'foreground' }, 'Plotline'),
        ),
        el(
          'p',
          'sp-fine',
          { fg: 'mutedText' },
          'Planning software for small teams.',
        ),
      ),
      col('Product', ['Features', 'Pricing', 'Integrations']),
      col('Company', ['About', 'Careers', 'Contact']),
      col('Resources', ['Guides', 'Help center', 'Status']),
    ),
    h(
      'div',
      { class: 'sp-wrap sp-foot-base' },
      el(
        'span',
        'sp-fine',
        { fg: 'mutedText' },
        '© 2026 Plotline, Inc. A fictional company.',
      ),
    ),
  );

  const root = el(
    'div',
    'sp-root',
    { bg: 'canvas', fg: 'foreground' },
    header,
    hero,
    features,
    band,
    testimonial,
    cta,
    footer,
  );
  // The specimen is a picture of a website: hidden from assistive
  // technology (its headings and landmarks are not part of the app).
  // Callers provide a text alternative. Its links have no href, so
  // nothing inside is focusable.
  root.setAttribute('aria-hidden', 'true');
  void options;
  root.setAttribute('data-specimen', '');
  return root;
}
