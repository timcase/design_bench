// Specimen pages: a design-system reference for the type system, a
// sample blog post and a sample dashboard. They sit in
// .preview/typography/ and link the project's site/stylesheets/ CSS.
// Pages use the project's built color when there is one, and neutral
// colors otherwise.

import { fontFileName } from './css.ts';
import type { StyleName } from './roles.ts';
import { ARTICLE, DASHBOARD } from './sample.ts';
import { MAX_VW, MIN_VW } from './scale.ts';
import type { FaceSystem, System } from './system.ts';

/** The first preferred style the project has, else Body M. */
export function pickStyle(s: System, prefs: StyleName[]): StyleName {
  const own = new Set(s.styles.map((st) => st.name));
  return prefs.find((p) => own.has(p)) ?? 'Body M';
}

const cls = (s: System, prefs: StyleName[]) =>
  pickStyle(s, prefs).toLowerCase().replace(' ', '-');

/** A variant's class if the project has it, else a style's. */
function variantCls(s: System, name: string, prefs: StyleName[]): string {
  const v = s.variants.find((x) => x.name.toLowerCase() === name);
  return v ? name : cls(s, prefs);
}

const NEUTRAL = `:root {
    --text: #1b1b1b; --text-muted: #5f5f5f; --background: #ffffff;
    --surface-1: #f4f4f4; --border: #dcdcdc;
    --primary: #3d3d3d; --primary-text: #3d3d3d;
    --primary-surface: #ececec; --primary-border: #c8c8c8;
    --success-text: #2f6b3a; --success-surface: #e7f2e9;
    --info-text: #2f5597; --info-surface: #e8eef8;
    --warning-text: #8a5a14; --warning-surface: #f7eedf;
  }`;

/** The one upright file to preload per face. */
export function preloadFile(face: FaceSystem, s: System): string {
  if (!face.static) return fontFileName(face, 'variable', false);
  const counts = new Map<number, number>();
  for (const st of s.styles.filter((x) => x.face === face.family)) {
    counts.set(st.weight, (counts.get(st.weight) ?? 0) + 1);
  }
  const [weight] = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  return fontFileName(face, weight, false);
}

/** Where a page finds the typography CSS and fonts. */
const DIST = '../../site/stylesheets/typography/';

function head(
  s: System,
  title: string,
  css: string,
  color: boolean,
): string {
  const colors = color
    ? ['tokens', 'semantic']
        .map(
          (f) =>
            `<link rel="stylesheet" ` +
            `href="../../site/stylesheets/color/${f}.css">`,
        )
        .join('\n')
    : '';
  const preloads = s.faces
    .filter((f) => f.preload)
    .map(
      (f) =>
        `<link rel="preload" href="${DIST}fonts/${preloadFile(f, s)}" ` +
        'as="font" ' +
        'type="font/woff2" crossorigin>',
    )
    .join('\n');
  const own = ['fonts', 'tokens', 'semantic', 'base']
    .map((f) => `<link rel="stylesheet" href="${DIST}${f}.css">`)
    .join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${s.project.name} · ${title}</title>
${preloads}
${colors}
${own}
<style>
  ${color ? '' : NEUTRAL}
  body { margin: 0; background: var(--background); }
  .page { max-width: 960px; margin: 0 auto; padding: 32px 24px 64px; }
  nav { font: 13px/1.4 system-ui, sans-serif; margin-bottom: 32px; }
  nav a { margin-right: 16px; }
  ${css}
</style>
</head>
<body>
<div class="page">
<nav><a href="reference.html">Reference</a>
<a href="blog.html">Blog</a>
<a href="dashboard.html">Dashboard</a></nav>
`;
}

const FOOT = '</div>\n</body>\n</html>\n';

// Reference

const px = (n: number) => `${n.toFixed(2)}px`;

export function renderReference(s: System, color = false): string {
  const ui = `font: 13px/1.4 system-ui, sans-serif;`;
  const css = `
  .ref, .ref table { ${ui} color: var(--text); }
  .ref h1 { font-size: 20px; margin: 0 0 4px; }
  .ref h2 { font-size: 16px; margin: 32px 0 8px; }
  .ref table { border-collapse: collapse; width: 100%; }
  .ref td, .ref th { padding: 6px 12px 6px 0; text-align: left;
    vertical-align: top; border-bottom: 1px solid var(--border); }
  .ref code { font: 12px ui-monospace, monospace; }
  .ref .sample { overflow-wrap: anywhere; }
  .ref .muted { color: var(--text-muted); }`;
  const faces = s.faces
    .map(
      (f) => `<tr><td>${f.family}${f.monospace ? ' (monospace)' : ''}</td>
<td><code>${f.token}</code></td>
<td>${f.static ? 'static' : 'variable'}; weights ${f.weights.join(', ')};
italic ${f.italic}</td>
<td><code>${f.fallbacks.stack.join(', ')}</code></td></tr>`,
    )
    .join('\n');
  const sizes = s.sizes
    .map(
      (z) => `<tr><td>${z.step}</td><td><code>--font-size-${z.name}</code></td>
<td>${px(z.mobile)}</td><td>${px(z.desktop)}</td></tr>`,
    )
    .join('\n');
  const styles = s.styles
    .map((st) => {
      const size = s.sizes.find((z) => z.step === st.step)!;
      const tokens = ['size', 'weight', 'lineheight', 'family']
        .map((p) => `<code>--${st.slug}-${p}</code>`)
        .join('<br>');
      return `<tr><td class="sample"><div class="${st.slug}">${st.name}
· The quick brown fox</div></td>
<td>${tokens}</td>
<td>${st.face}<br>step ${st.step} · weight ${st.weight}
· line height ${st.lineHeight}<br>${px(size.mobile)} at ${MIN_VW}px
· ${px(size.desktop)} at ${MAX_VW}px</td></tr>`;
    })
    .join('\n');
  const variants = s.variants
    .map(
      (v) => `<tr><td><div class="${v.name.toLowerCase()}">${v.name}
· The quick brown fox</div></td><td><code>.${v.name.toLowerCase()}</code>
</td><td>${v.base}, italic</td></tr>`,
    )
    .join('\n');
  const warnings = s.warnings
    .map((w) => `<li>${w}</li>`)
    .join('\n');
  return (
    head(s, 'reference', css, color) +
    `<div class="ref">
<h1>${s.project.name} type system</h1>
<p class="muted">Colors: ${color ? 'the project color' : 'neutral'}.
Smallest text: ${px(s.smallest.mobile)} at ${MIN_VW}px,
${px(s.smallest.desktop)} at ${MAX_VW}px.</p>
<h2>Faces</h2>
<table>${faces}</table>
<h2>Scale</h2>
<table><tr><th>Step</th><th>Token</th><th>${MIN_VW}px</th>
<th>${MAX_VW}px</th></tr>${sizes}</table>
<h2>Styles</h2>
<table>${styles}</table>
${variants ? `<h2>Variants</h2>\n<table>${variants}</table>` : ''}
${warnings ? `<h2>Notes</h2>\n<ul>${warnings}</ul>` : ''}
</div>
` +
    FOOT
  );
}

// Blog

export function renderBlog(s: System, color = false): string {
  const a = ARTICLE;
  const title = cls(s, ['Display M', 'Display L', 'Headline L']);
  const section = cls(s, ['Headline M', 'Headline L']);
  const standfirst = cls(s, ['Body L', 'Body M']);
  const meta = cls(s, ['Body S', 'Label S', 'Body M']);
  const body = cls(s, ['Body M']);
  const kicker = cls(s, ['Label M', 'Label L', 'Body S']);
  const caption = variantCls(s, 'caption', ['Body S']);
  const quote = variantCls(s, 'quote', ['Body M']);
  const css = `
  article { color: var(--text); }
  article > * { margin: 0 0 16px; }
  article h2 { margin-top: 40px; }
  figure { margin: 32px 0; }
  .kicker { color: var(--primary-text); }
  .photo { height: 220px; background: var(--primary-surface);
    border-radius: 8px; }
  blockquote { margin: 32px 0; padding-left: 20px;
    border-left: 3px solid var(--primary); }`;
  const sections = a.sections
    .map((sec) => {
      const ps = sec.paragraphs
        .map((p) => `<p class="${body}">${p}</p>`)
        .join('\n');
      const list = sec.list
        ? `<ul class="${body}">${sec.list
            .map((i) => `<li>${i}</li>`)
            .join('')}</ul>`
        : '';
      return `<h2 class="${section}">${sec.heading}</h2>\n${ps}\n${list}`;
    })
    .join('\n');
  return (
    head(s, 'blog', css, color) +
    `<article>
<p class="${kicker} kicker">${a.kicker}</p>
<h1 class="${title}">${a.title}</h1>
<p class="${standfirst}">${a.standfirst}</p>
<p class="${meta}" style="color: var(--text-muted)">${a.byline}</p>
<figure><div class="photo"></div>
<figcaption class="${caption}">${a.caption}</figcaption></figure>
${sections}
<blockquote class="${quote}">${a.quote}</blockquote>
</article>
` +
    FOOT
  );
}

// Dashboard

export function renderDashboard(s: System, color = false): string {
  const d = DASHBOARD;
  const title = cls(s, ['Headline L', 'Display M']);
  const metricValue = cls(s, ['Headline M', 'Headline L']);
  const label = cls(s, ['Label M', 'Label L']);
  const meta = cls(s, ['Body S', 'Label S', 'Body M']);
  const th = cls(s, ['Title M', 'Label M']);
  const td = cls(s, ['Body S', 'Body M']);
  const css = `
  .dash { color: var(--text); }
  .cards { display: grid; grid-template-columns: repeat(4, 1fr);
    gap: 12px; margin: 24px 0; }
  .card { background: var(--primary-surface); border-radius: 8px;
    border: 1px solid var(--primary-border);
    padding: 16px; }
  .card p { margin: 0; }
  .filters { display: flex; gap: 16px; margin-bottom: 16px; }
  .filters label { display: flex; flex-direction: column; gap: 4px; }
  .filters select { font: inherit; padding: 4px; }
  .dash table { border-collapse: collapse; width: 100%; }
  .dash th, .dash td { padding: 8px 12px 8px 0; text-align: left;
    border-bottom: 1px solid var(--border); }
  .dash .num { text-align: right; }
  .card .value { color: var(--primary-text); }
  .dash thead th { border-bottom: 2px solid var(--primary); }
  .status { padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
  .status.success { color: var(--success-text);
    background: var(--success-surface); }
  .status.info { color: var(--info-text); background: var(--info-surface); }
  .status.warning { color: var(--warning-text);
    background: var(--warning-surface); }
  @media (max-width: 700px) {
    .cards { grid-template-columns: repeat(2, 1fr); }
  }`;
  const cards = d.metrics
    .map(
      (m) => `<div class="card"><p class="${label}">${m.label}</p>
<p class="${metricValue} value tabular">${m.value}</p></div>`,
    )
    .join('\n');
  const filters = d.filters
    .map(
      (f) => `<label class="${label}">${f}<select><option>All</option>
</select></label>`,
    )
    .join('\n');
  const thead = d.columns
    .map(
      (c, i) =>
        `<th class="${th}${d.numeric[i] ? ' num' : ''}">${c}</th>`,
    )
    .join('');
  const rows = d.rows
    .map((r, row) => {
      const [label, kind] = d.status[row];
      const status = `<span class="status ${kind}">${label}</span>`;
      const cells = [r[0], r[1], status, ...r.slice(2)];
      const tds = cells.map((c, i) =>
        d.numeric[i]
          ? `<td class="num">${c}</td>`
          : `<td class="${td}">${c}</td>`,
      );
      return `<tr>${tds.join('')}</tr>`;
    })
    .join('\n');
  return (
    head(s, 'dashboard', css, color) +
    `<div class="dash">
<h1 class="${title}">${d.title}</h1>
<p class="${meta}" style="color: var(--text-muted)">${d.updated}</p>
<div class="cards">${cards}</div>
<div class="filters">${filters}</div>
<table class="${td}"><thead><tr>${thead}</tr></thead>
<tbody>${rows}</tbody></table>
</div>
` +
    FOOT
  );
}

// Index

/** typography/dist/index.html: links each example's specimen pages,
 * relative to typography/dist/. */
export function renderIndex(names: string[]): string {
  const page = (n: string, f: string) =>
    `<a href="../../../examples/${n}/.preview/typography/${f}.html">${f}</a>`;
  const items = names
    .map(
      (n) =>
        `<li><b>${n}</b>: ${['reference', 'blog', 'dashboard']
          .map((f) => page(n, f))
          .join('\n· ')}</li>`,
    )
    .join('\n');
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Typography projects</title>
<style>body { font: 15px/1.5 system-ui, sans-serif; margin: 32px; }</style>
</head>
<body>
<h1>Typography projects</h1>
<ul>
${items}
</ul>
</body>
</html>
`;
}
