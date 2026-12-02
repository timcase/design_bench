// Writes dist/<name>/tokens.css, semantic.css, swatches.html and
// dashboard.html for every <name>_palette file, or only the names given
// as arguments.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { wcagContrast } from 'culori';
import {
  STEPS,
  allFamilies,
  paletteCategories,
  paletteFiles,
  readPalette,
  type Palette,
} from '../src/brand.ts';
import { compareScales, type Similarity } from '../src/compare.ts';
import { STATUS, chooseStatus, type StatusChoice } from '../src/status.ts';
import {
  MAX_STEP,
  buildFamily,
  tokenScale,
  type Context,
  type Placement,
  type Swatch,
} from '../src/scale.ts';
import {
  refIn,
  resolve,
  semanticTokens,
  type Token,
} from '../src/semantic.ts';

interface Scale {
  name: string;
  swatches: Swatch[];
  placements: Placement[];
}

/** Light mode draws on the palette's white, dark mode on its black. */
function modesFor(palette: Palette) {
  const { white, black } = palette.range;
  return [
    { name: 'light', bg: white, fg: black },
    { name: 'dark', bg: black, fg: white },
  ].map((m) => ({
    ...m,
    ctx: { range: palette.range, mode: m.name } as Context,
  }));
}

type Built = ReturnType<typeof buildScales>;

/** Sample app drawn only with semantic tokens, copied per palette. */
const DASHBOARD = new URL('../templates/dashboard.html', import.meta.url);

const only = process.argv.slice(2);
/** STATUS_MINIMUMS=off builds without the per-role minimum saturation. */
const statusOptions = { minimums: process.env.STATUS_MINIMUMS !== 'off' };
if (!statusOptions.minimums) console.log('status minimums: off');
const palettes = paletteFiles().filter(
  (p) => only.length === 0 || only.includes(p.name),
);
if (palettes.length === 0) {
  console.error('no matching *_palette files');
  process.exit(1);
}
for (const p of palettes) buildPalette(p.name, p.url);
writeIndex(
  paletteFiles().map((p) => ({ name: p.name, palette: readPalette(p.url) })),
);

/** dist/index.html: every palette with a link to its swatch page. */
function writeIndex(all: { name: string; palette: Palette }[]) {
  const rows = all
    .map(
      ({ name, palette }) => `<a href="${name}/swatches.html">
      <h2>${name}</h2><div>${palette.colors
        .map((c) => `<span style="background:${c.hex}"></span>`)
        .join('')}</div><small>white ${palette.range.white} · black
        ${palette.range.black} · 4.5:1 at ${palette.range.aaDistance}
        steps apart</small></a>`,
    )
    .join('');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Palettes</title><style>
  body { font: 14px system-ui, sans-serif; margin: 32px; }
  a { display: block; color: inherit; text-decoration: none;
    padding: 12px 16px; border-radius: 8px; max-width: 480px; }
  a:hover { background: #f2f2f2; }
  h2 { margin: 0 0 8px; font-size: 16px; }
  span { display: inline-block; width: 56px; height: 32px;
    border-radius: 4px; margin-right: 6px; }
  small { display: block; margin-top: 6px; color: #666; }
</style></head><body><h1>Palettes</h1>${rows}</body></html>
`;
  const dist = new URL('../dist/', import.meta.url);
  mkdirSync(dist, { recursive: true });
  writeFileSync(new URL('index.html', dist), html);
}

function buildScales(palette: Palette) {
  const groups = allFamilies(palette, statusOptions).map((g) => ({
    group: g.group,
    families: g.specs.map(buildFamily),
  }));
  return modesFor(palette).map((mode) => ({
    mode,
    groups: groups.map((g) => ({
      group: g.group,
      scales: g.families.map((f): Scale => ({
        name: f.spec.name,
        ...tokenScale(f, STEPS, mode.ctx),
      })),
    })),
  }));
}

function buildPalette(name: string, url: URL): void {
  const palette = readPalette(url);
  const built = buildScales(palette);
  for (const { mode, groups: gs } of built) {
    for (const s of gs.flatMap((g) => g.scales)) {
      for (const p of s.placements.filter((p) => p.step === null)) {
        console.warn(
          `${name} ${mode.name}: ${s.name} ${p.hex} has no safe step ` +
            `(natural position ${p.position.toFixed(1)})`,
        );
      }
    }
  }
  reportNames(name, palette);
  const status = chooseStatus(
    palette.colors.map((c) => c.hex),
    statusOptions,
  );
  for (const c of status.filter((c) => c.collides)) {
    console.warn(
      `${name}: status ${c.name} is within ` +
        `${c.nearest!.distance.toFixed(0)}° of ${c.nearest!.hex}; ` +
        'consider using that palette scale instead',
    );
  }
  const similarities = compareScales(built[0].groups.flatMap((g) => g.scales));
  const light = built[0].groups.flatMap((g) => g.scales);
  const primitives = new Map(
    light.flatMap((s) => s.swatches.map((w) => [`${s.name}-${w.step}`, w.hex])),
  );
  const bases = new Map(light.map((s) => [s.name, s.placements[0].step!]));
  const semantic = semanticTokens(
    palette,
    bases,
    paletteCategories(palette),
  );
  for (const role of palette.roles) {
    const fill = semantic.find((t) => t.name === role.name)!.light;
    if (fill !== `${role.scale}-${bases.get(role.scale)}`) {
      console.warn(
        `${name}: ${role.name} uses ${fill}, not the ${role.scale} base ` +
          'color, so its label reaches 4.5:1',
      );
    }
  }
  const dist = new URL(`../dist/${name}/`, import.meta.url);
  mkdirSync(dist, { recursive: true });
  writeFileSync(new URL('tokens.css', dist), tokensCss(name, palette, built));
  writeFileSync(new URL('semantic.css', dist), semanticCss(name, semantic));
  writeFileSync(
    new URL('dashboard.html', dist),
    readFileSync(DASHBOARD, 'utf8').replaceAll('{{name}}', name),
  );
  writeFileSync(
    new URL('swatches.html', dist),
    swatchesHtml(name, palette, built, similarities, status, {
      tokens: semantic,
      hex: (ref) => resolve(ref, primitives, palette),
    }),
  );
  const { white, black, aaDistance } = palette.range;
  console.log(
    `wrote dist/${name}/: tokens, semantic tokens and swatches ` +
      `(white ${white}, black ${black}: 4.5:1 at ${aaDistance} steps)`,
  );
  for (const s of similarities.filter((s) => s.duplicate)) {
    console.log(`  near-duplicate: ${s.a} ~ ${s.b} (${s.maxDelta.toFixed(3)})`);
  }
}

function nameNote(c: Palette['colors'][number]): string {
  if (!c.match) return '';
  const weak = c.match.weak ? ' <b>(weak match)</b>' : '';
  return ` · named automatically${weak}`;
}

/** Prints automatic names so they can be locked into the palette file,
 * and warns when a name describes its color poorly. */
function reportNames(name: string, palette: Palette): void {
  const auto = palette.colors.filter((c) => c.match);
  if (auto.length === 0) return;
  console.log(
    `${name}: named automatically (copy into ${name}_palette to lock):`,
  );
  for (const c of auto) {
    console.log(`  ${c.hex.toUpperCase()} ${c.name}`);
    if (c.match!.weak) {
      console.warn(
        `  weak match: ${c.hex} is ${c.match!.distance.toFixed(3)} from ` +
          `"${c.name}"; name it by hand or add a closer name to NAMES`,
      );
    }
  }
}

function tokensCss(name: string, palette: Palette, built: Built): string {
  const { white, black, aaDistance } = palette.range;
  const body = built[0].groups
    .map(({ group, scales }) => {
      const lines = scales.flatMap((s) => [
        ...s.swatches.map((w) => `  --color-${s.name}-${w.step}: ${w.hex};`),
        ...s.placements
          .filter((p) => p.step !== null)
          .map(
            (p) =>
              `  --color-${s.name}-base: var(--color-${s.name}-` +
              `${p.step});`,
          ),
      ]);
      return `  /* ${group} */\n${lines.join('\n')}`;
    })
    .join('\n\n');
  return `/* Generated by scripts/build.ts from ${name}_palette.
 * Do not edit.
 * Primitives: static values for building semantic tokens, not for use
 * in components. They are the same in light and dark mode.
 * Step 0 is white, step 100 black. Steps ${aaDistance} apart have at
 * least 4.5:1 contrast (WCAG AA), in either direction.
 * Dark mode: step 100 - n against black matches step n against white,
 * so a semantic token that uses step n in light mode uses 100 - n in
 * dark mode.
 * --color-<name>-base is the color each scale is built around.
 */
:root {
  --color-white: ${white};
  --color-black: ${black};

${body}
}
`;
}

/** One declaration, wrapped when it would pass 80 columns. */
function declaration(name: string, value: string): string {
  const line = `  --${name}: ${value};`;
  if (line.length <= 80) return line;
  return `  --${name}: ${value.replace(/, /, ',\n    ')};`;
}

function semanticCss(name: string, tokens: Token[]): string {
  const v = (ref: string) => `var(--color-${ref})`;
  const groups = [...new Set(tokens.map((t) => t.group))];
  const body = groups
    .map((group) => {
      const lines = tokens
        .filter((t) => t.group === group)
        .map((t) =>
          declaration(
            t.name,
            t.light === t.dark
              ? v(t.light)
              : `light-dark(${v(t.light)}, ${v(t.dark)})`,
          ),
        );
      return `  /* ${group} */\n${lines.join('\n')}`;
    })
    .join('\n\n');
  return `/* Generated by scripts/build.ts from ${name}_palette.
 * Do not edit. Needs tokens.css.
 * Semantic tokens: use these in components. light-dark() follows
 * color-scheme, which matches the system by default; set
 * data-theme="light" or "dark" on an element to force a mode.
 * Text and text-muted reach 4.5:1 on background and both surfaces;
 * border-strong and focus reach 3:1 on them; focus is the ring color
 * for :focus-visible outlines, never a role's fill. Each role (error,
 * primary ...) has a fill, an on- color for labels on it, and text,
 * surface and border colors that keep the same promises.
 */
:root {
  color-scheme: light dark;
}

[data-theme='light'] {
  color-scheme: light;
}

[data-theme='dark'] {
  color-scheme: dark;
}

:root {
${body}
}
`;
}

interface SemanticView {
  tokens: Token[];
  hex: (ref: string) => string;
}

/** Sample UI drawn with the semantic tokens themselves, in each mode. */
function semanticSection(view: SemanticView): string {
  const roles = view.tokens
    .filter((t) => t.group !== 'category')
    .filter((t) => view.tokens.some((o) => o.name === `on-${t.name}`))
    .map((t) => t.name);
  const demo = (mode: string) => `<div class="demo" data-theme="${mode}">
    <h2>${mode} mode</h2>
    <div class="card">
      <h4>Card on surface-1</h4>
      <p class="muted">Muted text on a card, with a border.</p>
      <input placeholder="Input with border-strong">
      <div class="sunken">surface-2 with muted text</div>
      <p>${roles
        .map(
          (r) => `<button style="background:var(--${r});
            color:var(--on-${r})">${r}</button>`,
        )
        .join(' ')}</p>
      <p>${view.tokens
        .filter((t) => t.group === 'category' && !t.name.startsWith('on-'))
        .map(
          (t) => `<span class="cat" style="background:var(--${t.name});
            color:var(--on-${t.name})">${t.name.replace('category-', '')}
            </span>`,
        )
        .join('')} categories</p>
    </div>
    ${roles
      .map(
        (r) => `<div class="alert" style="background:var(--${r}-surface);
          border-color:var(--${r}-border)"><b style="color:var(--${r}-text)"
          >${r}</b> body text on ${r}-surface.
          <span style="color:var(--${r}-text)">${r}-text link</span></div>`,
      )
      .join('')}
  </div>`;
  const chip = (ref: string) =>
    `<span class="chip" style="background:${view.hex(ref)}"></span>` +
    `<code>${ref}</code>`;
  const rows = view.tokens
    .map(
      (t) => `<tr><td><code>--${t.name}</code></td>
        <td>${chip(refIn(t, 'light'))}</td>
        <td>${chip(refIn(t, 'dark'))}</td></tr>`,
    )
    .join('');
  return `<h2 style="margin:24px 32px 0">Semantic tokens</h2>
<p style="margin:4px 32px">Drawn with <code>semantic.css</code>. Every
text color here reaches 4.5:1 on the surfaces it sits on, in both
modes; strong borders reach 3:1.</p>
<div class="demos">${demo('light')}${demo('dark')}</div>
<table><tr><th>token</th><th>light</th><th>dark</th></tr>${rows}</table>`;
}

function swatchesHtml(
  name: string,
  palette: Palette,
  built: Built,
  similarities: Similarity[],
  status: StatusChoice[],
  semantic: SemanticView,
): string {
  const panels = built
    .map(({ mode, groups: gs }) => {
      // Columns run by contrast with the page; labels give the
      // primitive each swatch is, which in dark mode is step 100 - n.
      const token = (step: number) =>
        mode.name === 'dark' ? MAX_STEP - step : step;
      const body = gs
        .map(
          ({ group, scales }) =>
            `<h3>${group}</h3>` +
            scales
              .map((s) => scaleRow(s, group === 'brand', token))
              .join(''),
        )
        .join('');
      return `<section class="panel" style="background:${mode.bg};
        color:${mode.fg}"><h2>${mode.name} mode</h2>
        <div class="row head"><span></span>${STEPS.map(
          (s) => `<span>${token(s)}</span>`,
        ).join('')}</div>${body}</section>`;
    })
    .join('');
  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<title>${name} tonal scales</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="semantic.css">
<style>
  body { margin: 0; font: 13px/1.4 system-ui, sans-serif; }
  header { padding: 24px 32px 8px; max-width: 900px; }
  h1 { margin: 0 0 4px; font-size: 20px; }
  h2 { margin: 0 0 12px; font-size: 16px; text-transform: capitalize; }
  h3 { margin: 20px 0 6px; font-size: 13px; text-transform: uppercase;
    letter-spacing: 0.06em; opacity: 0.7; }
  .panel { padding: 24px 32px 32px; }
  .row { display: grid; grid-template-columns: 72px
    repeat(${STEPS.length}, 1fr); gap: 3px; margin: 3px 0; }
  .head span { font-size: 11px; opacity: 0.6; }
  .name { font: 12px ui-monospace, monospace; align-self: center; }
  .sw { height: 52px; border-radius: 4px; padding: 4px; font-size: 9.5px;
    display: flex; flex-direction: column; justify-content: flex-end;
    box-shadow: inset 0 0 0 1px rgb(128 128 128 / 0.2); }
  .sw.anchor { outline: 2px solid #e5484d; outline-offset: 1px; }
  .sw.anchor.generated { outline-style: dashed; }
  .key { display: inline-block; width: 14px; height: 10px;
    vertical-align: -1px; margin: 0 2px; outline: 2px solid #e5484d; }
  table { border-collapse: collapse; margin: 8px 32px 32px; }
  td, th { padding: 3px 12px 3px 0; text-align: left; }
  .dup { color: #c2410c; font-weight: 600; }
  code { font: 12px ui-monospace, monospace; }
  .chip { display: inline-block; width: 48px; height: 28px;
    border-radius: 4px; margin-right: 6px; }
  .names { display: flex; gap: 20px; margin: 12px 0; }
  .names figure { margin: 0; }
  .names .chip { width: 72px; height: 40px; display: block;
    margin-bottom: 4px; }
  .names small { color: #666; }
  .demos { display: grid; grid-template-columns: 1fr 1fr; gap: 16px;
    margin: 12px 32px; }
  .demo { background: var(--background); color: var(--text);
    padding: 20px; border-radius: 8px; border: 1px solid var(--border); }
  .demo .card { background: var(--surface-1); padding: 16px;
    border: 1px solid var(--border); border-radius: 8px;
    margin-bottom: 12px; }
  .demo h4 { margin: 0 0 4px; }
  .demo .muted { color: var(--text-muted); margin: 0 0 10px; }
  .demo input { font: inherit; padding: 6px 8px; border-radius: 4px;
    border: 1px solid var(--border-strong); background: var(--background);
    color: var(--text); width: 60%; }
  .demo .sunken { background: var(--surface-2); color: var(--text-muted);
    padding: 8px; border-radius: 4px; margin: 10px 0; }
  .demo button { font: inherit; border: 0; padding: 6px 12px;
    border-radius: 4px; margin: 0 4px 4px 0; }
  .demo .cat { display: inline-grid; place-items: center; width: 28px;
    height: 28px; border-radius: 50%; margin-right: 4px;
    font-weight: 700; font-size: 12px; }
  .demo .alert { padding: 8px 12px; border: 1px solid; border-radius: 6px;
    margin-top: 8px; }
  .chip.end { width: 20px; height: 14px; margin: 0 4px;
    vertical-align: -2px; box-shadow: 0 0 0 1px #999; }
</style>
</head>
<body>
<header>
  <h1>${name} tonal scales</h1>
  <p><a href="dashboard.html">Sample dashboard</a> drawn with
  <code>semantic.css</code>.</p>
  <div class="names">${palette.colors
    .map(
      (c) => `<figure><span class="chip" style="background:${c.hex}"></span>
        <figcaption><code>${c.name}</code><br><small>${c.hex}${nameNote(
          c,
        )}</small></figcaption></figure>`,
    )
    .join('')}</div>
  <p>White <span class="chip end" style="background:${palette.range.white}">
  </span><code>${palette.range.white}</code> and black
  <span class="chip end" style="background:${palette.range.black}"></span>
  <code>${palette.range.black}</code>: step 0 is white and step 100 black.
  Dark mode uses the same primitives, reversed: step 100 - n against
  black looks like step n against white.
  <b>Any two steps ${palette.range.aaDistance} apart reach 4.5:1.</b></p>
  <p>One scale per color in <code>${name}_palette</code>, plus status
  and neutral scales. Each swatch shows its hex and contrast with the page
  background.</p>
  <p><span class="key"></span> solid outline: a color from the palette,
  placed exactly. <span class="key" style="outline-style:dashed"></span>
  dashed outline: a generated color the scale is built around (status
  and neutral scales).</p>
</header>
${panels}
<h2 style="margin:24px 32px 0">Similar scales</h2>
<p style="margin:4px 32px">Largest difference between same-numbered steps
(Oklab ΔE; about 0.02 is barely visible). Pairs under 0.035 are
flagged as near-duplicates.</p>
${similarityTable(similarities.slice(0, 10))}
<h2 style="margin:24px 32px 0">Status colors</h2>
<p style="margin:4px 32px">Each status color keeps a hue range that
still reads correctly, moves within it away from the palette's colors,
and takes on the palette's saturation.</p>
${statusTable(status)}
${semanticSection(semantic)}
</body>
</html>
`;
}

function scaleRow(
  s: Scale,
  fromPalette: boolean,
  token: (step: number) => number,
): string {
  const cells = s.swatches
    .map((w) => {
      const ink =
        wcagContrast(w.hex, '#000') > wcagContrast(w.hex, '#fff')
          ? '#000'
          : '#fff';
      const p = s.placements.find((p) => p.step === w.step);
      const title =
        `${s.name}-${token(w.step)} okhsl(${w.h.toFixed(0)}, ` +
        `${(w.s * 100).toFixed(0)}%, ${(w.l * 100).toFixed(0)}%)` +
        (p ? ` — base color, natural position ${p.position.toFixed(1)}` : '');
      const cls = w.anchor
        ? fromPalette
          ? ' anchor'
          : ' anchor generated'
        : '';
      return `<div class="sw${cls}"
        style="background:${w.hex};color:${ink}" title="${title}">
        <span>${w.hex}</span><span>${w.contrast.toFixed(2)}</span></div>`;
    })
    .join('');
  return `<div class="row"><span class="name">${s.name}</span>${cells}</div>`;
}

function statusTable(rows: StatusChoice[]): string {
  const spec = (n: string) => STATUS.find((s) => s.name === n)!;
  return `<table><tr><th>status</th><th>hue</th><th>preferred</th>
    <th>range</th><th>saturation</th><th>minimum</th>
    <th>nearest palette color</th></tr>
    ${rows
      .map(
        (r) => `<tr><td><code>${r.name}</code></td><td>${r.h}°</td>
        <td>${spec(r.name).h}°</td><td>${spec(r.name).range.join('–')}°</td>
        <td>${r.s.toFixed(2)}</td>
        <td>${
          statusOptions.minimums && spec(r.name).minS
            ? spec(r.name).minS.toFixed(2)
            : '—'
        }</td>
        <td>${
          r.nearest
            ? `<span class="chip" style="width:14px;height:10px;
              background:${r.nearest.hex}"></span><code>${r.nearest.hex}
              </code> ${r.nearest.distance.toFixed(0)}° away`
            : '—'
        }${r.collides ? ' <span class="dup">collides</span>' : ''}</td>
        </tr>`,
      )
      .join('')}</table>`;
}

function similarityTable(rows: Similarity[]): string {
  return `<table><tr><th>scales</th><th>max ΔE</th><th></th></tr>${rows
    .map(
      (r) =>
        `<tr><td><code>${r.a}</code> ~ <code>${r.b}</code></td>
        <td>${r.maxDelta.toFixed(3)}</td><td class="${
          r.duplicate ? 'dup' : ''
        }">${r.duplicate ? 'near-duplicate' : ''}</td></tr>`,
    )
    .join('')}</table>`;
}
