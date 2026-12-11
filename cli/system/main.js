import { stylesheetsSettled } from './wait.js';
import { keepScroll, restoreScroll } from './scroll.js';
import { parse as parseYaml } from 'yaml';
import { converter, formatHex, parse } from 'culori';

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const P = document.querySelector('meta[name=design-bench-project]')
  .content;
const PATHS = JSON.parse(document.querySelector(
  'meta[name=design-bench-paths]').content);
const MODE = q.get('mode') ?? 'system';
const pretty = (s) => s.replace(/_/g, ' ')
  .replace(/^./, (c) => c.toUpperCase());

const get = async (url, kind = 'text') => {
  const r = await fetch(url);
  return r.ok ? r[kind]() : '';
};
const yaml = async (url) => parseYaml(await get(url)) ?? {};

keepScroll();
// Stylesheets are already linked in the page; wait for any still
// loading, but never on one that failed.
const loaded = stylesheetsSettled(
  document.querySelectorAll('link[rel=stylesheet]'));
if (MODE !== 'system') document.documentElement.dataset.theme = MODE;
$('name').textContent = $('bar-name').textContent = pretty(P);

// Switchers keep the place on the page.
const go = (k, v) => { q.set(k, v); location.search = q; };
for (const b of $('modes').children) {
  b.setAttribute('aria-pressed', b.dataset.mode === MODE);
  b.onclick = () => go('mode', b.dataset.mode);
}

/** A length token in px now, measured, since clamp() isn't
 * resolved in getPropertyValue. */
const probe = document.createElement('div');
probe.style.cssText = 'position:absolute;visibility:hidden;height:0';
document.body.append(probe);
const px = (v) => {
  probe.style.width = v;
  return Math.round(probe.getBoundingClientRect().width * 10) / 10;
};
const raw = (name) => getComputedStyle(document.documentElement)
  .getPropertyValue(name).trim();
const icon = (id, cls = '') => `<svg class="icon ${cls}" aria-hidden=
  "true"><use href="${PATHS.sheets}icons/icons.svg#${id}"/></svg>`;

// ---- The settings: each tool's project file, defaults shown.
const files = Object.fromEntries(await Promise.all([
  'typography', 'spacing', 'sizing', 'radius', 'borders', 'elevation',
  'motion', 'icons', 'imagery'].map(async (t) =>
  [t, await yaml(`${PATHS.config}${t}.yaml`)])));
const palette = await yaml(`${PATHS.config}color.yaml`);
const chip = (k, v, def) => v == null
  ? `<span class="chip default">${k}: ${def}</span>`
  : `<span class="chip">${k}: ${v}</span>`;
const colors = (palette.colors ?? []).map((c) => typeof c === 'string'
  ? c : Object.entries(c).map(([n, h]) => `${n} ${h}`)[0]);
const t = files.typography;
const faces = Object.keys(t.faces ?? {});
const mono = Object.keys(t.monospace ?? {});
const im = files.imagery;
const mediums = ['photography', 'illustration', 'abstract']
  .filter((m) => im[m]?.placements?.length)
  .map((m) => `${m}: ${[im[m].placements].flat().join(', ')}`);
const e = files.elevation;
const recipe = [
  ['Color', colors.map((c) => `<span class="chip">${c}</span>`).join('')
    + Object.entries(palette.roles ?? {}).map(([r, v]) =>
      chip(r, v)).join('')],
  ['Typography', chip('faces', [...faces, ...mono].join(' + '))
    + chip('scale', t.scale) + chip('mobile', t['scale mobile'])
    + chip('tier', t.tier, 'standard')],
  ['Spacing', chip('density', files.spacing.density, 'default')],
  ['Sizing', chip('target', files.sizing.target, 'medium')
    + chip('page', files.sizing.page, 'medium')],
  ['Radius', chip('roundness', files.radius.roundness, 'medium')],
  ['Borders', chip('lines', files.borders.lines, 'thin')],
  ['Elevation', chip('depth', e.depth, 'outlined')
    + (e.depth === 'hard'
      ? chip('hard-shadows', e['hard-shadows'], 'down') : '')],
  ['Motion', chip('motion', files.motion.motion, 'subtle')],
  ['Icons', chip('family', files.icons.family)],
  ['Imagery', mediums.map((m) => `<span class="chip">${m}</span>`)
    .join('') || '<span class="chip default">none</span>'],
];
$('recipe').innerHTML = recipe.map(([k, v]) =>
  `<dt>${k}</dt><dd>${v}</dd>`).join('');

// ---- Color
// Roles in the color tool's own groups (its /* comments */), one row
// per family: error, on-error, error-text ... share a row.
const sem = await get(`${PATHS.sheets}color/semantic.css`);
const groups = [];
const seen = new Set();
for (const [, note, role] of sem.matchAll(
  /\/\*\s*(\w[\w ]*?)\s*\*\/\s*$|^\s*--([\w-]+):/gm)) {
  if (note) groups.push({ name: note, rows: new Map() });
  else if (groups.length && !seen.has(role)) {
    seen.add(role);
    const base = role.replace(/^on-/, '');
    const family = base.startsWith('category') ? base
      : base === 'background' ? 'surface'
        : base.replace(new RegExp('-(text|surface|border|hover|muted'
          + '|disabled|strong|\\d+)$'), '');
    const rows = groups.at(-1).rows;
    rows.set(family, [...(rows.get(family) ?? []), role]);
  }
}
/** The color to write "Aa" in, so each swatch reads. */
const ink = (r) => {
  if (r.startsWith('on-')) return r.slice(3);
  if (seen.has(`on-${r}`)) return `on-${r}`;
  const fam = r.replace(/-(surface|border)$/, '');
  if (r !== fam && seen.has(`${fam}-text`)) return `${fam}-text`;
  return /^(background|surface|border$)/.test(r) ? 'text' : 'background';
};
$('roles').innerHTML = groups.filter((g) => g.rows.size).map((g) =>
  `<div class="role-group"><h4 class="label-l">${pretty(g.name)}</h4>
  ${[...g.rows].map(([fam, roles]) => `<div class="role-row">
    <span class="label-m muted">${fam}</span>
    <div class="role-swatches">${roles.map((r) => `<button
      class="swatch" data-color="--${r}" aria-pressed="false"><span
      class="fill label-l" style="background:var(--${r});
      color:var(--${ink(r)})">Aa</span><span class="name label-s">${r}
      </span></button>`).join('')}</div></div>`).join('')}</div>`)
  .join('');
const ctoks = await get(`${PATHS.sheets}color/tokens.css`);
const scales = [...ctoks.matchAll(
  /--color-([\w-]+)-base:\s*var\(--color-\1-(\d+)\)/g)];
const STEPS = Array.from({ length: 21 }, (_, i) => i * 5);
$('ramps').innerHTML = scales.map(([, n, base]) => `<div class="ramp">
  <b class="label-m">${n}</b>${STEPS.map((s) => `<button
    data-color="--color-${n}-${s}" aria-pressed="false"
    aria-label="--color-${n}-${s}" title="--color-${n}-${s}"
    class="${+base === s ? 'base' : ''}"
    style="background:var(--color-${n}-${s})"></button>`).join('')}
  </div>`).join('') + `<div class="ramp-steps label-s muted"><span>
  </span>${STEPS.map((s) => `<span>${s}</span>`).join('')}</div>`;

// The inspector. Primitives are hex in tokens.css; roles are
// light-dark() pairs of primitives in semantic.css. culori is the
// library the color tool builds with, so the numbers match it.
const hexOf = Object.fromEntries([...ctoks.matchAll(
  /(--color-[\w-]+):\s*(#[0-9a-f]{3,8})\b/gi)].map((m) => m.slice(1)));
const aliasOf = Object.fromEntries([...ctoks.matchAll(
  /(--color-[\w-]+):\s*var\((--color-[\w-]+)\)/g)].map((m) =>
  m.slice(1)));
const v = String.raw`var\((--color-[\w-]+)\)`;
const pair = new RegExp(
  String.raw`(--[\w-]+):\s*light-dark\(\s*${v},\s*${v}\s*\)`, 'g');
const roleOf = Object.fromEntries([...sem.matchAll(pair)]
  .map(([, r, l, d]) => [r, { light: l, dark: d }]));
const dark = () => (document.documentElement.dataset.theme
  ?? (matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark' : 'light')) === 'dark';
const toOklch = converter('oklch');
const toOkhsl = converter('okhsl');
const n = (v, d) => (Number.isFinite(v) ? +v.toFixed(d) : 'none');
const pct = (v, d = 1) => (Number.isFinite(v) ? `${n(v * 100, d)}%`
  : 'none');

function inspect(token) {
  let prim = token;
  let chain = '';
  const role = roleOf[token];
  if (role) {
    prim = dark() ? role.dark : role.light;
    chain = `${dark() ? 'Dark' : 'Light'} mode: ${prim}. ` +
      `Light ${role.light} · dark ${role.dark}.`;
  }
  while (aliasOf[prim]) {
    chain ||= `Points to ${aliasOf[prim]}.`;
    prim = aliasOf[prim];
  }
  // Anything else: ask the browser what it resolved to.
  let hex = hexOf[prim];
  if (!hex) {
    probe.style.color = `var(${token})`;
    hex = formatHex(parse(getComputedStyle(probe).color));
    chain ||= 'Resolved by the browser.';
  }
  const c = parse(hex);
  const lch = toOklch(c);
  const hsl = toOkhsl(c);
  const rgb = ['r', 'g', 'b'].map((k) => Math.round(c[k] * 255));
  const rows = [
    ['token', `var(${token})`],
    ['hex', hex],
    ['rgb', `rgb(${rgb.join(' ')})`],
    ['oklch', `oklch(${pct(lch.l, 2)} ${n(lch.c, 4)} ${n(lch.h, 2)})`],
    ['okhsl', `okhsl(${n(hsl.h, 2)} ${pct(hsl.s)} ${pct(hsl.l)})`],
  ];
  $('ins-swatch').style.background = hex;
  $('ins-name').textContent = token;
  $('ins-chain').textContent = chain ||
    'A primitive: the same in light and dark mode.';
  $('ins-formats').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt>
    <dd>${v}</dd><button class="copy label-m" data-copy="${v}">Copy
    </button>`).join('');
  for (const b of document.querySelectorAll('[data-color]')) {
    b.setAttribute('aria-pressed', b.dataset.color === token);
  }
}
let current = '--primary';
$('color').addEventListener('click', async (e) => {
  const pick = e.target.closest('[data-color]');
  if (pick) inspect(current = pick.dataset.color);
  const copy = e.target.closest('[data-copy]');
  if (copy) {
    await navigator.clipboard.writeText(copy.dataset.copy);
    copy.textContent = 'Copied';
    setTimeout(() => (copy.textContent = 'Copy'), 1200);
  }
});
matchMedia('(prefers-color-scheme: dark)')
  .addEventListener('change', () => inspect(current));
const sizeBar = () => document.documentElement.style.setProperty(
  '--bar-h', `${document.querySelector('.bar').offsetHeight}px`);
sizeBar();
addEventListener('resize', sizeBar);

// ---- Typography
const STYLES = ['display', 'headline', 'title', 'body', 'label']
  .flatMap((r) => ['l', 'm', 's'].map((s) => `${r}-${s}`));
$('type-note').textContent = `${[...faces, ...mono].join(' and ')}, on a
  ${t.scale} scale (${t['scale mobile'] ?? 'same'} on small screens).
  Fifteen styles by job; sizes are fluid.`;
$('styles').innerHTML = STYLES.map((s) => `<div class="type-row">
  <span class="label-m muted">.${s}</span>
  <span class="${s} sample">The quick brown fox jumps over the lazy
    dog 0123456789</span><span class="readout" data-style="${s}">
  </span></div>`).join('');

// ---- Spacing
const SPACE = ['000', '00', '0', '1', '2', '3', '4', '5']
  .map((s) => `space-${s}`)
  .concat(['space-detail-1', 'space-detail-2', 'space-detail-3']);
$('spaces').innerHTML = SPACE.map((s) => `<div class="bar-row">
  <code class="label-m">--${s}</code><span><i style="width:var(--${s})">
  </i></span><span class="readout" data-px="--${s}"></span></div>`)
  .join('');

// ---- Sizing
$('sizes').innerHTML = `
  <button class="btn">Control height</button>
  <span class="readout" data-px="--control-height"></span>
  <button class="btn" style="min-block-size:var(--control-height-min);
    padding-inline:var(--space-0)">Minimum</button>
  <span class="readout" data-px="--control-height-min"></span>
  <span class="readout">page width: <span data-raw="--page-width">
  </span></span>`;

// ---- Radius
$('radii').innerHTML = [['detail', 'tags, menu rows'],
  ['control', 'buttons, fields'], ['container', 'cards, dialogs'],
  ['round', 'pills, avatars']].map(([r, use]) => `<div class="box"
    style="border-radius:var(--radius-${r})"><code class="label-m">
    --radius-${r}</code><span class="body-s muted">${use}</span>
    <span class="readout" data-px="--radius-${r}"></span></div>`)
  .join('');

// ---- Borders
$('lines').innerHTML = [['border-width', 'outlines'],
  ['border-width-divider', 'dividers'],
  ['border-width-emphasis', 'emphasis, errors']].map(([b, use]) =>
  `<div class="box" style="border-width:var(--${b});
    border-color:var(--text);border-radius:var(--radius-container)">
    <code class="label-m">--${b}</code><span class="body-s muted">
    ${use}</span><span class="readout" data-px="--${b}"></span></div>`)
  .join('') + `<div class="box demo-focus"
    style="border-radius:var(--radius-container)"><code class="label-m">
    --focus-width</code><span class="body-s muted">focus ring, offset
    <span data-px="--focus-offset"></span></span><span class="readout"
    data-px="--focus-width"></span></div>`;

// ---- Elevation
$('depths').innerHTML = [['resting', 'cards, panels'],
  ['raised', 'hovered cards, scrolled headers'],
  ['pressed', 'a card held down'],
  ['floating', 'menus, popovers, toasts'],
  ['overlay', 'dialogs, sheets'], ['scrim', 'behind dialogs']]
  .map(([d, use]) => `<div class="box depth ${d}"><b class="title-s">
    ${d}</b><span class="body-s">${use}</span></div>`).join('');

// ---- Motion
const MOVES = ['fast', 'mid', 'slow'].flatMap((d) => [
  [`--duration-${d}`, '--ease-enter', `${d} enter`],
  [`--duration-${d}-move`, '--ease-move', `${d} move`],
  [`--duration-${d}-exit`, '--ease-exit', `${d} exit`]]);
$('moves').innerHTML = MOVES.map(([dur, ease, name]) =>
  `<div class="bar-row"><span class="label-m">${name}</span>
    <div class="track"><i style="transition-duration:var(${dur});
      transition-timing-function:var(${ease})"></i></div>
    <span class="readout" data-raw="${dur}"></span></div>`).join('');
$('stagger').innerHTML = ['Inbox', 'Reports', 'Invoices', 'Clients',
  'Settings'].map((n, i) => `<li style="--i:${i}">${n}</li>`).join('');
$('play').onclick = () => {
  for (const tr of document.querySelectorAll('.track')) {
    tr.style.setProperty('--w', tr.clientWidth + 'px');
    tr.classList.toggle('go');
  }
  const s = $('stagger');
  s.classList.remove('in');
  void s.offsetWidth;
  s.classList.add('in');
};

// ---- Icons
const sprite = await get(`${PATHS.sheets}icons/icons.svg`);
const ids = [...sprite.matchAll(/symbol id="([^"]+)"/g)].map((m) => m[1]);
const domain = new Set([files.icons.domain ?? []].flat());
$('inline-icon').innerHTML = `${icon('calendar')}Next to text, an icon
  is one capital letter tall and sits on the baseline.`;
$('icon-grid').innerHTML = ids.map((id) => `<figure
  class="${domain.has(id) ? 'domain' : ''}">${icon(id, 'standalone')}
  <figcaption class="label-s">${id}</figcaption></figure>`).join('');

// ---- Imagery
const used = Object.fromEntries(['photography', 'illustration',
  'abstract'].flatMap((m) => [im[m]?.placements ?? []].flat()
  .map((p) => [p, m])));
const has = async (u) => (await fetch(u, { method: 'HEAD' })).ok;
const sample = (n) => `${PATHS.imagery}${n}-960.webp`;
$('imagery-note').textContent = Object.keys(used).length
  ? `Where images go, and what kind. ${im.photography?.treatment
    ? `Brand photos are ${im.photography.treatment}.` : ''}`
  : 'This project uses no images; placements fall back to type.';
const cells = [];
for (const [place, medium] of Object.entries(used)) {
  let body;
  const n = place === 'opener' ? 'opener-1' : place;
  if (medium === 'abstract') {
    body = `<div class="frame-photo pattern" style="
      display:grid;place-items:center;border-radius:var(--image-radius);
      background:var(--surface-1)"><b class="title-m">Welcome back</b>
      </div>`;
  } else if (await has(sample(n))) {
    body = `<div class="over-image" style="border-radius:
      var(--image-radius)"><figure class="frame-photo image-frame
      brand-photo"><img alt="" src=
      "${sample(n)}"></figure><b class="title-m" style="position:absolute;
      inset:auto var(--space-1) var(--space-1)">${pretty(place)}</b>
      </div>`;
  } else {
    body = `<div class="frame-photo image-frame missing">
      ${icon('image', 'standalone')}</div>`;
  }
  cells.push(`<figure class="stack-1">${body}<figcaption class="label-m">
    ${place} <span class="muted">· ${medium}</span></figcaption>
    </figure>`);
}
$('placements').innerHTML = cells.join('');
$('ratios').innerHTML = ['square', 'portrait', 'standard', 'photo',
  'wide', 'cinema'].map((r) => `<figure class="stack-1"><div
  class="frame-${r} image-frame"></div>
  <figcaption class="label-m">${r} <span class="readout" data-raw=
  "--ratio-${r}"></span></figcaption></figure>`).join('');

// ---- Together
$('buttons').innerHTML = `
  <button class="btn primary with-icon">${icon('plus')}New report
  </button><button class="btn with-icon">${icon('download')}Export
  </button><button class="btn ghost with-icon">${icon('filter')}Filter
  </button><button class="btn danger" id="open">Delete…</button>`;
$('open').onclick = () => $('dialog').showModal();
for (const b of document.querySelectorAll('[data-close]')) {
  b.onclick = () => $('dialog').close();
}
$('alerts').innerHTML = [['info', 'bell', 'Your export is ready.'],
  ['success', 'check', 'Report saved.'],
  ['warning', 'calendar', 'Your trial ends in 3 days.'],
  ['error', 'close', 'Couldn’t reach the server.']].map(([r, i, m]) =>
  `<div class="alert body-m" style="--s:var(--${r}-surface);
    --t:var(--${r}-text);--b:var(--${r}-border)">${icon(i)}${m}</div>`)
  .join('');
const pic = [...Object.keys(used)].find((p) => used[p] !== 'abstract');
const pn = pic === 'opener' ? 'opener-1' : pic;
const cardImg = pic && await has(sample(pn)) ? `<figure
  class="frame-wide image-frame brand-photo" style="border-radius:0">
  <img alt="" src="${sample(pn)}"></figure>` : '';
$('cards').innerHTML = [['Q3 revenue', 1, 'Finance'],
  ['Hiring plan', 2, 'People'], ['Vendor review', 3, 'Ops'],
  ['Roadmap', 4, 'Product']].map(([title, c, tag], i) =>
  `<article class="card">${i === 0 ? cardImg : ''}<div class="box-1 stack-00">
    <span><span class="tag label-s" style="--c:var(--category-${c});
      --on:var(--on-category-${c})">${tag}</span></span>
    <h3 class="title-m">${title}</h3>
    <p class="body-s muted">Updated 2 hours ago</p></div></article>`)
  .join('');
$('menu').innerHTML = [['edit', 'Rename'], ['download', 'Download'],
  ['star', 'Favourite'], ['trash', 'Delete']].map(([i, l]) =>
  `<button role="menuitem" class="body-m with-icon">${icon(i)}${l}
  </button>`).join('');

// ---- Live readouts, refreshed on resize since sizes are fluid.
function readouts() {
  for (const el of document.querySelectorAll('[data-px]')) {
    el.textContent = `${px(`var(${el.dataset.px})`)}px`;
  }
  for (const el of document.querySelectorAll('[data-raw]')) {
    const v = raw(el.dataset.raw);
    el.textContent = v === 'none' ? 'none (full width)' : v;
  }
  for (const el of document.querySelectorAll('[data-style]')) {
    const c = getComputedStyle(el.previousElementSibling);
    el.textContent = `${parseFloat(c.fontSize).toFixed(1)}px / ` +
      `${(parseFloat(c.lineHeight) / parseFloat(c.fontSize)).toFixed(2)}`
      + ` · ${c.fontWeight}`;
  }
}
await loaded;
await document.fonts.ready;
inspect(current);
// The page was built after the browser jumped to #section, or
// restored a scroll place on a half-built page: redo either now.
if (!restoreScroll() && location.hash) {
  document.querySelector(location.hash)?.scrollIntoView();
}
requestAnimationFrame(readouts);
addEventListener('resize', readouts);
