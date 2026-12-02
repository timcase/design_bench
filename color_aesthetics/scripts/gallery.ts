// Writes docs/review/gallery.html: a self-contained visual review set.
//   - Labeled mode: each aesthetic with its description, reference
//     palette, profile summary, and v2 candidates (v1 beside them on
//     request).
//   - Blind mode: shuffled candidate sets from both versions under codes,
//     with no names or profile values. The reviewer guesses the
//     aesthetic and rates harmony, appeal and distinctiveness.
//   - Ratings export as JSON (and can be re-imported to continue).
// Version and aesthetic are stored with each set but hidden in blind
// mode. No network access; no persistence beyond export.
//
//   npm run gallery

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { aesthetics, families } from '../src/data/catalog';
import { generateCandidates } from '../src/generator/generate';
import { createRng } from '../src/generator/random';
import {
  defaultSettings,
  GENERATOR_VERSION,
  roleHexes,
} from '../src/generator/types';
import { getGenerationProfile, getProfile } from '../src/model/profile';
import type { PaletteRole } from '../src/model/types';

const ROOT = resolve(__dirname, '..');
const SEEDS = ['eval-1', 'eval-2'];

interface GPalette {
  roles: Record<PaletteRole, string>;
  colors: string[];
}
interface GSet {
  code: string;
  aestheticId: string;
  version: number;
  seed: string;
  palettes: GPalette[];
  /** Included in blind mode. */
  blind: boolean;
}

const v1 = JSON.parse(
  readFileSync(resolve(ROOT, 'docs/baseline/v1-palettes.json'), 'utf8'),
) as {
  id: string;
  sets: {
    seed: string;
    candidates: { swatches: { role: string; hex: string }[] }[];
  }[];
}[];

/** Frozen v2 output, written by scripts/snapshot.ts before version 3. */
const v2 = JSON.parse(
  readFileSync(resolve(ROOT, 'docs/baseline/v2-palettes.json'), 'utf8'),
) as {
  id: string;
  sets: {
    seed: string;
    candidates: { roles: Record<PaletteRole, string>; colors: string[] }[];
  }[];
}[];

function v1Palette(sw: { role: string; hex: string }[]): GPalette {
  const get = (r: string) => sw.find((s) => s.role === r)?.hex;
  const color = get('primary') ?? get('secondary') ?? get('accent')!;
  return {
    roles: {
      canvas: get('ground')!,
      surface: get('support') ?? get('ground')!,
      foreground: get('anchor')!,
      primary: color,
      secondary: get('secondary') ?? color,
      accent: get('accent') ?? get('secondary') ?? color,
    },
    colors: sw.map((s) => s.hex),
  };
}

// Blind mode compares the frozen v2 output with the current generator
// for the same seeds (the question after the review fixes). Version 1
// appears in the labeled comparison only.
const sets: Omit<GSet, 'code'>[] = [];
for (const a of aesthetics) {
  for (const seed of SEEDS) {
    sets.push({
      aestheticId: a.id,
      version: GENERATOR_VERSION,
      seed,
      blind: true,
      palettes: generateCandidates(
        getGenerationProfile(a.id),
        defaultSettings,
        seed,
      ).map((c) => ({
        roles: roleHexes(c),
        colors: c.colors.map((s) => s.hex),
      })),
    });
    const prev = v2
      .find((x) => x.id === a.id)!
      .sets.find((s) => s.seed === seed)!;
    sets.push({
      aestheticId: a.id,
      version: 2,
      seed,
      blind: true,
      palettes: prev.candidates.map((c) => ({
        roles: c.roles,
        colors: c.colors,
      })),
    });
    const old = v1
      .find((x) => x.id === a.id)!
      .sets.find((s) => s.seed === seed)!;
    sets.push({
      aestheticId: a.id,
      version: 1,
      seed,
      blind: false,
      palettes: old.candidates.map((c) => v1Palette(c.swatches)),
    });
  }
}
const shuffled = createRng(`gallery-blind-order-v${GENERATOR_VERSION}`).shuffle(
  sets.filter((s) => s.blind),
);
const coded: GSet[] = [
  ...shuffled.map((s, i) => ({
    ...s,
    code: `S${String(i + 1).padStart(3, '0')}`,
  })),
  ...sets
    .filter((s) => !s.blind)
    .map((s, i) => ({ ...s, code: `R${String(i + 1).padStart(3, '0')}` })),
];

const info = aesthetics.map((a) => {
  const p = getProfile(a.id);
  const g = getGenerationProfile(a.id);
  return {
    id: a.id,
    name: a.name,
    family: families.find((f) => f.id === a.familyId)!.name,
    description: a.description,
    reference: a.palette,
    profile: [
      ['Temperature', p.temperature.source],
      ['Chroma', p.chroma.source],
      ['Lightness', p.lightness.source],
      ['Hue family', p.hueFamily.source],
      ['Contrast', p.contrast.source],
      ['Hue diversity', p.hueDiversity.source],
      ['Hue harmony', p.hueHarmony.source],
      ['Neutral dominance', p.neutralDominance.source],
      ['Accent strategy', p.accentStrategy.source],
      ['Treatment', g.treatment.source],
      ['Field color', g.fieldColor],
    ],
    corrections: g.corrections.map(
      (c) => `${c.characteristic}: ${c.source} → ${c.normalized}`,
    ),
  };
});

const data = JSON.stringify({
  sets: coded,
  info,
  generatedAt: `v${GENERATOR_VERSION}`,
});

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Palette review gallery</title>
<style>
:root{font-family:ui-sans-serif,system-ui,sans-serif;color:#1a1c1f;
background:#f2f3f4}
body{margin:0;padding:24px;max-width:1400px;margin:auto}
h1{font-size:28px;margin:0 0 8px}
h2{font-size:20px;margin:32px 0 6px}
p{max-width:75ch;line-height:1.5}
.bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:16px 0}
button,select,input,textarea{font:inherit}
button{border:1px solid #9ea3a9;background:#fff;border-radius:6px;
padding:6px 12px;cursor:pointer}
button[aria-pressed=true]{background:#1a1c1f;color:#fff;border-color:#1a1c1f}
:focus-visible{outline:2px solid #1a1c1f;outline-offset:2px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));
gap:12px}
.cand{background:#fff;border:1px solid #d8dbdf;border-radius:8px;padding:8px}
.comp{position:relative;height:110px;border-radius:4px;overflow:hidden;
border:1px solid #d8dbdf}
.comp .t{position:absolute;left:8%;top:13px;width:34%;height:8px;
border-radius:2px}
.comp .s{position:absolute;left:8%;right:8%;top:32px;bottom:12px;
border-radius:6px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}
.comp .l{height:5px;width:70%;border-radius:2px}
.comp .l2{width:45%}
.comp .row{display:flex;gap:8px;align-items:center;margin-top:auto}
.comp .p{width:60px;height:18px;border-radius:4px}
.comp .q{width:38px;height:18px;border-radius:4px}
.comp .a{width:14px;height:14px;border-radius:50%;margin-left:auto}
.strip{display:flex;height:22px;margin-top:6px;border-radius:3px;
overflow:hidden}
.strip span{flex:1}
.hex{font-size:11px;color:#5f656c;margin-top:4px;word-break:break-all}
.meta{font-size:13px;color:#474d54}
.ref{display:flex;height:40px;max-width:360px;border-radius:4px;
overflow:hidden;margin:8px 0}
.ref span{flex:1}
dl{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;font-size:13px;
margin:8px 0}
dt{color:#5f656c}dd{margin:0}
.rate{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));
gap:10px;background:#fff;border:1px solid #d8dbdf;border-radius:8px;
padding:12px;margin-top:10px}
.rate label{display:flex;flex-direction:column;font-size:13px;gap:4px}
.ver{font-size:12px;font-weight:600}
.set{margin-bottom:28px}
.done{font-size:12px;color:#474d54}
</style>
</head>
<body>
<h1>Palette review gallery</h1>
<p>Review generated palettes for aesthetic fidelity. Use <strong>blind
mode first</strong>, before looking at labels, so recognizability is judged
without knowing the intended aesthetic. Blind mode mixes
version 2 and the current version under codes (for the same seeds); the
version is recorded but not shown. Version 1 appears only in the labeled
comparison. Each tile shows an abstract composition (canvas, surface panel,
text lines in the foreground color, primary and secondary marks, accent
dot) and the palette's distinct colors.</p>
<p>Ratings stay in this page until you export them. Save the exported file
in <code>docs/review/ratings/</code> and run <code>npm run evaluate</code>.
See <code>docs/visual-evaluation.md</code>.</p>
<div class="bar" role="group" aria-label="Mode">
<button type="button" id="m-blind" aria-pressed="true">Blind review</button>
<button type="button" id="m-labeled" aria-pressed="false">Labeled</button>
<button type="button" id="m-compare" aria-pressed="false">
Labeled with earlier versions</button>
<span style="flex:1"></span>
<label for="reviewer">Reviewer</label>
<input id="reviewer" placeholder="initials">
<button type="button" id="export">Export ratings</button>
<label for="import" class="meta">Import</label>
<input type="file" id="import" accept="application/json">
<span id="count" class="done" role="status"></span>
</div>
<main id="out"></main>
<script id="data" type="application/json">
${data.replace(/</g, '\\u003c')}
</script>
<script>
const D = JSON.parse(document.getElementById('data').textContent);
const CURRENT = Math.max(...D.sets.map((s) => s.version));
const info = Object.fromEntries(D.info.map((x) => [x.id, x]));
const ratings = {};
let mode = 'blind';
const el = (t, a = {}, ...kids) => {
  const e = document.createElement(t);
  for (const [k, v] of Object.entries(a)) {
    if (k === 'style') Object.assign(e.style, v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k);
  return e;
};
function comp(r) {
  const s = (c) => ({ background: c });
  return el('div', { class: 'comp', style: s(r.canvas), 'aria-hidden': 'true' },
    el('div', { class: 't', style: s(r.foreground) }),
    el('div', { class: 's', style: s(r.surface) },
      el('div', { class: 'l', style: s(r.foreground) }),
      el('div', { class: 'l l2', style: s(r.foreground) }),
      el('div', { class: 'row' },
        el('div', { class: 'p', style: s(r.primary) }),
        el('div', { class: 'q', style: s(r.secondary) }),
        el('div', { class: 'a', style: s(r.accent) }))));
}
function cand(p, i) {
  return el('div', { class: 'cand' },
    el('div', { class: 'meta' }, 'Candidate ' + (i + 1)),
    comp(p.roles),
    el('div', { class: 'strip', 'aria-hidden': 'true' },
      p.colors.map((c) => el('span', { style: { background: c } }))),
    el('div', { class: 'hex' }, p.colors.join(' ')));
}
function rateForm(set) {
  const r = (ratings[set.code] ||= {});
  const num = (key, label) => {
    const sel = el('select', { id: set.code + key,
      onchange: (e) => {
        r[key] = Number(e.target.value) || undefined; upd();
      } },
      el('option', { value: '' }, '—'),
      [1, 2, 3, 4, 5].map((n) => el('option', { value: n }, String(n))));
    if (r[key]) sel.value = r[key];
    return el('label', { for: set.code + key }, label, sel);
  };
  const guess = el('select', { id: set.code + 'g',
    onchange: (e) => { r.guess = e.target.value || undefined; upd(); } },
    el('option', { value: '' }, '—'),
    D.info.map((x) => el('option', { value: x.id }, x.name)));
  if (r.guess) guess.value = r.guess;
  const muddy = el('input', { type: 'checkbox', id: set.code + 'm',
    onchange: (e) => { r.muddy = e.target.checked; upd(); } });
  if (r.muddy) muddy.checked = true;
  const notes = el('textarea', { id: set.code + 'n', rows: '2',
    oninput: (e) => { r.notes = e.target.value; } });
  if (r.notes) notes.value = r.notes;
  return el('div', { class: 'rate' },
    el('label', { for: set.code + 'g' }, 'Which aesthetic is this?', guess),
    num('harmony', 'Color harmony (1–5)'),
    num('appeal', 'Visual appeal (1–5)'),
    num('distinct', 'Variation between candidates (1–5)'),
    el('label', { for: set.code + 'm', style: { flexDirection: 'row',
      alignItems: 'center' } }, muddy, ' Unintended muddiness'),
    el('label', { for: set.code + 'n' }, 'Notes', notes));
}
function upd() {
  const n = Object.values(ratings).filter((r) =>
    r.guess || r.harmony || r.appeal || r.distinct || r.muddy).length;
  document.getElementById('count').textContent =
    n + ' of ' + D.sets.filter((x) => x.blind).length + ' sets rated';
}
function render() {
  const out = document.getElementById('out');
  out.replaceChildren();
  for (const b of ['blind', 'labeled', 'compare']) {
    document.getElementById('m-' + b).setAttribute('aria-pressed',
      String(mode === b));
  }
  if (mode === 'blind') {
    for (const set of D.sets.filter((x) => x.blind)) {
      out.append(el('section',
        { class: 'set', 'aria-label': 'Set ' + set.code },
        el('h2', {}, 'Set ' + set.code),
        el('div', { class: 'grid' }, set.palettes.map(cand)),
        rateForm(set)));
    }
    return;
  }
  for (const x of D.info) {
    const mine = D.sets.filter((s) => s.aestheticId === x.id &&
      (mode === 'compare' || s.version === CURRENT))
      .sort((a, b) => a.seed.localeCompare(b.seed) || b.version - a.version);
    out.append(el('section', { class: 'set' },
      el('h2', {}, x.name),
      el('div', { class: 'meta' }, x.family + '. ' + x.description),
      el('div', { class: 'ref', 'aria-label': 'Reference palette' },
        x.reference.map((c) => el('span', { style: { background: c },
          title: c }))),
      el('dl', {}, x.profile.flatMap(([k, v]) => [el('dt', {}, k),
        el('dd', {}, v)])),
      x.corrections.length ? el('p', { class: 'meta' },
        'Generation-profile corrections: ' + x.corrections.join('; ')) : null,
      mine.map((s) => el('div', {},
        el('div', { class: 'ver' }, 'Version ' + s.version + ', seed ' +
          s.seed + ' (' + s.code + ')'),
        el('div', { class: 'grid' }, s.palettes.map(cand))))));
  }
}
for (const b of ['blind', 'labeled', 'compare']) {
  document.getElementById('m-' + b).addEventListener('click', () => {
    mode = b; render();
  });
}
document.getElementById('export').addEventListener('click', () => {
  const rows = D.sets.flatMap((s) => {
    const r = ratings[s.code];
    if (!r) return [];
    return [{ code: s.code, aesthetic: s.aestheticId, version: s.version,
      seed: s.seed, ...r }];
  });
  const blob = new Blob([JSON.stringify({
    reviewer: document.getElementById('reviewer').value || 'anonymous',
    exportedAt: new Date().toISOString(),
    gallery: D.generatedAt,
    ratings: rows,
  }, null, 2)], { type: 'application/json' });
  const a = el('a', { href: URL.createObjectURL(blob),
    download: 'ratings-' + (document.getElementById('reviewer').value ||
      'anonymous') + '.json' });
  document.body.append(a); a.click(); a.remove();
});
document.getElementById('import').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const j = JSON.parse(await f.text());
  for (const r of j.ratings || []) {
    const { code, aesthetic, version, seed, ...rest } = r;
    ratings[code] = rest;
  }
  if (j.reviewer) document.getElementById('reviewer').value = j.reviewer;
  render(); upd();
});
render(); upd();
</script>
</body>
</html>
`;

mkdirSync(resolve(ROOT, 'docs/review/ratings'), { recursive: true });
writeFileSync(resolve(ROOT, 'docs/review/gallery.html'), html);
writeFileSync(resolve(ROOT, 'docs/review/ratings/.gitkeep'), '');
console.log(`Wrote docs/review/gallery.html (${coded.length} sets)`);
