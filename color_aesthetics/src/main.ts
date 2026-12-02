import '@fontsource-variable/schibsted-grotesk';
import './styles.css';
import { aesthetics } from './data/catalog';
import { renderCatalog } from './ui/catalogView';
import { renderDetail } from './ui/detailView';
import { renderPreview } from './ui/previewView';
import { h } from './ui/dom';
import { catalogState, parseRoute } from './ui/state';

const app = document.getElementById('app');
if (!app) throw new Error('Missing #app');

const spectrum = h(
  'div',
  { class: 'spectrum', 'aria-hidden': 'true' },
  aesthetics.flatMap((a) =>
    a.palette.map((hex) => h('span', { style: { background: hex } })),
  ),
);

const main = h('main', { id: 'main', tabindex: '-1' });

app.replaceChildren(
  h('a', { href: '#main', class: 'skip-link' }, 'Skip to content'),
  h(
    'header',
    { class: 'masthead' },
    spectrum,
    h(
      'div',
      { class: 'masthead-inner' },
      h('p', { class: 'wordmark' }, h('a', { href: '#/' }, 'Color aesthetics')),
      h(
        'p',
        { class: 'masthead-lede' },
        'Find a color aesthetic, see the characteristics that define it, ' +
          'and generate palettes that keep its character.',
      ),
    ),
  ),
  main,
  h('div', {
    id: 'toast',
    class: 'toast',
    role: 'status',
    'aria-live': 'polite',
  }),
);

let lastView: 'catalog' | 'detail' | 'preview' | null = null;

function route() {
  const r = parseRoute(location.hash);
  if (r.view === 'catalog') {
    renderCatalog(main);
    document.title = 'Color aesthetics';
    if (lastView === 'detail') {
      window.scrollTo(0, catalogState.scrollY);
    }
    lastView = 'catalog';
    return;
  }
  if (lastView === 'catalog') catalogState.scrollY = window.scrollY;
  if (r.view === 'preview') {
    renderPreview(main, r.id, r.generator, r.mode, r.device);
  } else {
    renderDetail(main, r.id, r.generator);
  }
  const title = main.querySelector('h1');
  document.title = `${title?.textContent ?? 'Aesthetic'} | Color aesthetics`;
  window.scrollTo(0, 0);
  title?.focus({ preventScroll: true });
  lastView = r.view;
}

// Remember scroll position before leaving the catalog via a link.
document.addEventListener('click', (e) => {
  const link = (e.target as Element).closest?.('a.card-link');
  if (link && lastView === 'catalog') catalogState.scrollY = window.scrollY;
});

window.addEventListener('hashchange', route);
route();
