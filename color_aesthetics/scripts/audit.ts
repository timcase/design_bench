// Post-fix palette audit.
//
// Regenerates the palettes covered by the independent review's
// baseline (docs/review/palette_audit.csv: 28 aesthetics × seeds eval-1
// and eval-2 × 4 candidates, all controls on Profile) with the current
// generator. Writes them in the same CSV format to a separate file and
// compares against the baseline. The baseline CSV is read, never
// written.
//
//   npm run audit
//
// Outputs:
//   docs/review/palette_audit_v3.csv     same columns as the baseline
//   docs/review/palette_audit_comparison.md

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contrastRatio, hexToOklch, relativeChroma } from '../src/color/space';
import { aesthetics } from '../src/data/catalog';
import { generateCandidates, polarityFor } from '../src/generator/generate';
import {
  defaultSettings,
  GENERATOR_VERSION,
  roleHexes,
  type Palette,
} from '../src/generator/types';
import { getGenerationProfile, getProfile } from '../src/model/profile';

const ROOT = resolve(__dirname, '..');
const BASELINE = resolve(ROOT, 'docs/review/palette_audit.csv');
const OUT_CSV = resolve(
  ROOT,
  `docs/review/palette_audit_v${GENERATOR_VERSION}.csv`,
);
const OUT_MD = resolve(ROOT, 'docs/review/palette_audit_comparison.md');
const SEEDS = ['eval-1', 'eval-2'];
const COLUMNS =
  'aesthetic,version,seed,candidate,canvas,surface,foreground,primary,' +
  'secondary,accent,canvas_text_contrast,surface_text_contrast,' +
  'canvas_text_AA,surface_text_AA';

interface Row {
  aesthetic: string;
  version: string;
  seed: string;
  candidate: number;
  canvas: string;
  surface: string;
  foreground: string;
  primary: string;
  secondary: string;
  accent: string;
  cr: number;
  sr: number;
}

function parse(csv: string): Row[] {
  const [header, ...lines] = csv.trim().split('\n');
  if (header.trim() !== COLUMNS) throw new Error('Unexpected CSV header');
  return lines.map((l) => {
    const f = l.split(',');
    return {
      aesthetic: f[0],
      version: f[1],
      seed: f[2],
      candidate: Number(f[3]),
      canvas: f[4],
      surface: f[5],
      foreground: f[6],
      primary: f[7],
      secondary: f[8],
      accent: f[9],
      cr: Number(f[10]),
      sr: Number(f[11]),
    };
  });
}

const r2 = (x: number) => Math.round(x * 100) / 100;
const baseline = parse(readFileSync(BASELINE, 'utf8'));

// ---------------------------------------------------------------- data

const current: (Row & { palette: Palette; id: string })[] = [];
for (const a of aesthetics) {
  const p = getGenerationProfile(a.id);
  for (const seed of SEEDS) {
    generateCandidates(p, defaultSettings, seed).forEach((c, i) => {
      const h = roleHexes(c);
      current.push({
        id: a.id,
        palette: c,
        aesthetic: a.name,
        version: String(GENERATOR_VERSION),
        seed,
        candidate: i + 1,
        ...h,
        cr: r2(contrastRatio(h.canvas, h.foreground)),
        sr: r2(contrastRatio(h.surface, h.foreground)),
      });
    });
  }
}

const csv = [
  COLUMNS,
  ...current.map((r) =>
    [
      r.aesthetic,
      r.version,
      r.seed,
      r.candidate,
      r.canvas,
      r.surface,
      r.foreground,
      r.primary,
      r.secondary,
      r.accent,
      r.cr,
      r.sr,
      r.cr >= 4.5 ? 'True' : 'False',
      r.sr >= 4.5 ? 'True' : 'False',
    ].join(','),
  ),
].join('\n');
writeFileSync(OUT_CSV, csv + '\n');

// ------------------------------------------------------------- metrics

const idByName = new Map(aesthetics.map((a) => [a.name, a.id]));
const sets: [string, Row[]][] = [
  ['v1 (baseline CSV)', baseline.filter((r) => r.version === '1')],
  ['v2 (baseline CSV)', baseline.filter((r) => r.version === '2')],
  [`v${GENERATOR_VERSION} (this audit)`, current],
];

const pct = (n: number, d: number) => `${n} (${Math.round((100 * n) / d)}%)`;
const strongField = (hex: string) => {
  const o = hexToOklch(hex);
  return o.c >= 0.045 && relativeChroma(o) > SOFT_LIMIT;
};
const SOFT_LIMIT = 0.38;
const darkCanvas = (r: Row) => hexToOklch(r.canvas).l < 0.42;
const lightOnly = new Set(
  aesthetics
    .filter((a) =>
      getProfile(a.id).lightness.accepted.every(
        (v) => !polarityFor(v).includes('dark'),
      ),
    )
    .map((a) => a.id),
);

interface Metric {
  label: string;
  f: (rows: Row[]) => string;
}
const metrics: Metric[] = [
  {
    label: 'Canvas = surface',
    f: (rs) => pct(rs.filter((r) => r.canvas === r.surface).length, rs.length),
  },
  {
    label: 'Primary = secondary',
    f: (rs) =>
      pct(rs.filter((r) => r.primary === r.secondary).length, rs.length),
  },
  {
    label: 'Secondary = accent',
    f: (rs) =>
      pct(rs.filter((r) => r.secondary === r.accent).length, rs.length),
  },
  {
    label: 'Canvas/foreground contrast < 4.5:1',
    f: (rs) => pct(rs.filter((r) => r.cr < 4.5).length, rs.length),
  },
  {
    label: 'Surface/foreground contrast < 4.5:1',
    f: (rs) => pct(rs.filter((r) => r.sr < 4.5).length, rs.length),
  },
  {
    label: 'Either text contrast < 4.5:1',
    f: (rs) =>
      pct(rs.filter((r) => r.cr < 4.5 || r.sr < 4.5).length, rs.length),
  },
  {
    label: `Strongly colored canvas (relative chroma > ${SOFT_LIMIT})`,
    f: (rs) => pct(rs.filter((r) => strongField(r.canvas)).length, rs.length),
  },
  {
    label: `Strongly colored surface (relative chroma > ${SOFT_LIMIT})`,
    f: (rs) => pct(rs.filter((r) => strongField(r.surface)).length, rs.length),
  },
  {
    label:
      'Dark canvas in aesthetics whose lightness accepts neither Dark ' +
      'nor Mixed',
    f: (rs) => {
      const sub = rs.filter((r) => lightOnly.has(idByName.get(r.aesthetic)!));
      return pct(sub.filter(darkCanvas).length, sub.length);
    },
  },
];

const out: string[] = [];
const w = (s = '') => out.push(s);
w('# Palette audit: before and after the review fixes');
w();
w(
  'Generated by `npm run audit`. The baseline is the independent ' +
    "review's `palette_audit.csv` (unchanged). The post-fix palettes use " +
    'the same aesthetics, seeds (`eval-1`, `eval-2`), candidate count (4) ' +
    `and settings (all controls on Profile), and are written to ` +
    `\`palette_audit_v${GENERATOR_VERSION}.csv\` in the same format. ` +
    'Contrast is the WCAG 2 ratio between the foreground and the canvas or ' +
    'surface, computed the same way for all versions. It checks text on ' +
    'those two roles only; it is not a full accessibility audit.',
);
w();
w(`| Metric | ${sets.map(([l]) => l).join(' | ')} |`);
w(`|---|${sets.map(() => '---:').join('|')}|`);
for (const m of metrics) {
  w(`| ${m.label} | ${sets.map(([, rs]) => m.f(rs)).join(' | ')} |`);
}
w();
w(
  'Each column has 224 palettes. "Strongly colored" fields are an added ' +
    "measure for the review's finding about aggressive chromatic canvases; " +
    'the threshold sits just above the soft-field cap (0.35) so it counts ' +
    'bold fields only.',
);
w();

// Per-aesthetic detail
w('## Per aesthetic');
w();
w(
  'Text-contrast failures (either role below 4.5:1), strongly colored ' +
    'fields (canvas or surface) and dark canvases, out of 8 palettes each.',
);
w();
w(
  '| Aesthetic | Text < 4.5 v1 → v2 → now | ' +
    'Strong fields v1 → v2 → now | Dark canvases v1 → v2 → now |',
);
w('|---|---|---|---|');
for (const a of aesthetics) {
  const per = sets.map(([, rs]) => rs.filter((r) => r.aesthetic === a.name));
  const f = (g: (r: Row) => boolean) =>
    per.map((rs) => rs.filter(g).length).join(' → ');
  w(
    `| ${a.name}${lightOnly.has(a.id) ? ' (light only)' : ''} | ` +
      `${f((r) => r.cr < 4.5 || r.sr < 4.5)} | ` +
      `${f((r) => strongField(r.canvas) || strongField(r.surface))} | ` +
      `${f(darkCanvas)} |`,
  );
}
w();

// Remaining notes from the generator
const notes = new Map<string, number>();
for (const r of current) {
  for (const n of r.palette.notes) {
    const k = n.replace(/\d+(\.\d+)?/g, 'N');
    notes.set(k, (notes.get(k) ?? 0) + 1);
  }
}
w('## Generator notes in the post-fix sample');
w();
w('| Note | Palettes |');
w('|---|---|');
for (const [n, c] of [...notes].sort((x, y) => y[1] - x[1]))
  w(`| ${n} | ${c} |`);
w();

writeFileSync(OUT_MD, out.join('\n') + '\n');
console.log(`Wrote ${OUT_CSV}`);
console.log(`Wrote ${OUT_MD}`);
for (const m of metrics) {
  console.log(m.label.padEnd(70), sets.map(([, rs]) => m.f(rs)).join(' | '));
}
