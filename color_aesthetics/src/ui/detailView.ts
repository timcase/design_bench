import {
  analyzeComposition,
  inferRoles,
  unmeasurableFromReference,
  type Measurement,
} from '../color/analyze';
import { activeFilterCount, filterCatalog } from '../catalog/search';
import { getAesthetic, getFamily } from '../data/catalog';
import { characteristicTests, measuredText } from '../generator/conformance';
import { generateCandidates } from '../generator/generate';
import { randomSeed } from '../generator/random';
import {
  GENERATOR_VERSION,
  rolesOf,
  type GenerationSettings,
  type Palette,
  type ResolvedCharacteristics,
} from '../generator/types';
import { arcFor, hueArcs } from '../model/hues';
import { distinctiveTraits } from '../model/insights';
import { getGenerationProfile, getProfile } from '../model/profile';
import {
  characteristicInfo,
  chromaScale,
  contrastScale,
  infoFor,
  labelFor,
  lightnessScale,
  hueDiversityScale,
  temperatureScale,
  type ScaleValue,
} from '../model/scales';
import type {
  Aesthetic,
  AestheticProfile,
  CharacteristicKey,
  GenerationProfile,
  PaletteRole,
} from '../model/types';
import { compositionPreview } from './composition';
import {
  formatOkhsl,
  formatOklch,
  statusBadge,
  swatchTile,
} from './components';
import { copyText, h, sr } from './dom';
import {
  catalogState,
  detailHash,
  previewHash,
  replaceHash,
  type GeneratorState,
} from './state';

export function renderDetail(
  root: HTMLElement,
  id: string,
  gen: GeneratorState,
): void {
  const a = getAesthetic(id);
  if (!a) {
    root.replaceChildren(
      h(
        'div',
        { class: 'not-found' },
        h('h1', null, 'Aesthetic not found'),
        h('p', null, `There is no aesthetic with the id "${id}".`),
        h('a', { href: '#/', class: 'back' }, 'Back to all aesthetics'),
      ),
    );
    return;
  }
  const profile = getProfile(a.id);
  const gp = getGenerationProfile(a.id);
  const family = getFamily(a.familyId);
  const reference = analyzeComposition({
    roles: inferRoles(a.palette),
    weights: gp.composition,
  });

  root.replaceChildren(
    h(
      'article',
      { class: 'detail', 'aria-labelledby': 'detail-title' },
      backLink(),
      h(
        'header',
        { class: 'detail-head' },
        h('p', { class: 'detail-family' }, family?.name),
        h('h1', { id: 'detail-title', tabindex: '-1' }, a.name),
        h('p', { class: 'detail-desc' }, a.description),
        h(
          'p',
          { class: 'detail-meta' },
          `Number ${a.number} of 28 in the reference catalog. Tags: `,
          a.tags.join(', '),
          '.',
        ),
      ),
      h(
        'section',
        { class: 'reference', 'aria-labelledby': 'ref-title' },
        h(
          'h2',
          { id: 'ref-title', class: 'section-title' },
          'Representative palette',
        ),
        h(
          'div',
          { class: 'tiles' },
          a.palette.map((hex) => swatchTile(hex)),
        ),
      ),
      recognizable(a, profile),
      h(
        'div',
        { class: 'detail-columns' },
        characteristicsSection(profile, gp, reference),
        variationsSection(a, gp, gen),
      ),
    ),
  );
}

function backLink(): HTMLElement {
  const active =
    activeFilterCount(catalogState.filters) > 0 ||
    catalogState.text.trim() !== '';
  const n = filterCatalog(catalogState).length;
  const label = active
    ? `Back to ${n} matching aesthetic${n === 1 ? '' : 's'}`
    : 'Back to all aesthetics';
  return h(
    'nav',
    { class: 'detail-nav', 'aria-label': 'Breadcrumb' },
    h(
      'a',
      { href: '#/', class: 'back' },
      h(
        'span',
        {
          class: 'back-arrow',
          'aria-hidden': 'true',
        },
        '‹',
      ),
      label,
    ),
  );
}

function recognizable(a: Aesthetic, p: AestheticProfile): HTMLElement {
  const traits = distinctiveTraits(p);
  return h(
    'section',
    { class: 'recognize', 'aria-labelledby': 'rec-title' },
    h(
      'h2',
      { id: 'rec-title', class: 'section-title' },
      'What makes it recognizable',
    ),
    h('p', { class: 'signature' }, a.signature),
    traits.length
      ? h(
          'div',
          { class: 'distinct' },
          h('p', { class: 'distinct-intro' }, 'Less common in the catalog:'),
          h(
            'ul',
            { class: 'distinct-list' },
            traits.map((t) =>
              h(
                'li',
                null,
                h('strong', null, t.label),
                ` (accepted by ${t.sharedBy} of 28 profiles)`,
              ),
            ),
          ),
        )
      : h(
          'p',
          { class: 'distinct-intro' },
          'Its individual characteristics are common in the catalog; ' +
            'the combination is what sets it apart.',
        ),
  );
}

// ---------------------------------------------------------------------
// Characteristics.
// ---------------------------------------------------------------------

function acceptedText(p: AestheticProfile, key: CharacteristicKey): string {
  if (key === 'hueFamily') {
    const hues = p.hueFamily.hues.map((x) => arcFor(x).label);
    const neutral = p.hueFamily.entries.some((e) => e.kind === 'neutral');
    const parts = [...hues, ...(neutral ? ['neutrals'] : [])];
    return parts.length ? parts.join(', ') : 'Neutrals only';
  }
  const c = p[key];
  return c.accepted.map((v) => labelFor(key, v)).join(', ');
}

function referenceCell(
  p: GenerationProfile,
  key: CharacteristicKey,
  m: Measurement,
): HTMLElement {
  if ((unmeasurableFromReference as readonly string[]).includes(key)) {
    return h(
      'td',
      null,
      h(
        'span',
        { class: 'measured' },
        'Four unlabeled colors cannot show this',
      ),
      statusBadge('unmeasured'),
    );
  }
  let ok: boolean;
  if (key === 'hueFamily') {
    const allowed = new Set(p.hueFamily.hues);
    ok =
      p.hueFamily.achromaticOnly ||
      m.hueClusters.every((c) => c.families.some((f) => allowed.has(f)));
  } else {
    const test = characteristicTests[key]!;
    ok = (p[key].accepted as string[]).some((v) => test(v, m));
  }
  return h(
    'td',
    null,
    h('span', { class: 'measured' }, measuredText(key, m)),
    ok ? statusBadge('match', 'Fits profile') : statusBadge('off'),
  );
}

function characteristicsSection(
  p: AestheticProfile,
  gp: GenerationProfile,
  reference: Measurement,
): HTMLElement {
  const groups = ['Color properties', 'Color relationships', 'Composition'];
  return h(
    'section',
    { class: 'characteristics', 'aria-labelledby': 'char-title' },
    h(
      'h2',
      { id: 'char-title', class: 'section-title' },
      'The nine characteristics',
    ),
    h(
      'p',
      { class: 'section-intro' },
      'The profile column quotes the source mapping. Where the ' +
        'generation profile corrects a value, the correction ' +
        'and its reason are shown. The last column measures the ' +
        'representative palette, with roles inferred by a heuristic, as ' +
        'a rough check on the mapping.',
    ),
    groups.map((g) =>
      h(
        'table',
        { class: 'char-table' },
        h('caption', null, g),
        h(
          'thead',
          null,
          h(
            'tr',
            null,
            h('th', { scope: 'col' }, 'Characteristic'),
            h('th', { scope: 'col' }, 'Profile'),
            h('th', { scope: 'col' }, 'Reference palette'),
          ),
        ),
        h(
          'tbody',
          null,
          characteristicInfo
            .filter((c) => c.group === g)
            .map((c) =>
              h(
                'tr',
                null,
                h(
                  'th',
                  { scope: 'row' },
                  h('span', { class: 'char-name' }, c.name),
                  h('span', { class: 'char-question' }, c.question),
                  h(
                    'span',
                    { class: c.editable ? 'mode mode-edit' : 'mode' },
                    c.editable ? 'Adjustable' : 'Set by profile',
                  ),
                ),
                h(
                  'td',
                  null,
                  h('span', { class: 'source' }, p[c.key].source),
                  correctionNote(gp, c.key),
                  h(
                    'span',
                    { class: 'accepted' },
                    'Accepts: ',
                    acceptedText(gp, c.key),
                  ),
                ),
                referenceCell(gp, c.key, reference),
              ),
            ),
        ),
      ),
    ),
    generationParameters(gp),
  );
}

function correctionNote(
  gp: GenerationProfile,
  key: CharacteristicKey,
): HTMLElement | null {
  const c = gp.corrections.find((x) => x.characteristic === key);
  if (!c) return null;
  return h(
    'span',
    { class: 'correction' },
    h('strong', null, `Generation profile: ${c.normalized}. `),
    c.rationale,
  );
}

function generationParameters(gp: GenerationProfile): HTMLElement {
  const weights = (Object.keys(gp.composition) as PaletteRole[])
    .map((r) => `${roleLabel[r]} ${Math.round(gp.composition[r] * 100)}%`)
    .join(', ');
  return h(
    'table',
    { class: 'char-table' },
    h('caption', null, 'Generation parameters (internal)'),
    h(
      'tbody',
      null,
      h(
        'tr',
        null,
        h(
          'th',
          { scope: 'row' },
          h('span', { class: 'char-name' }, 'Color treatment'),
          h(
            'span',
            { class: 'char-question' },
            'Tints, tones or shades: where colors sit in their hue',
          ),
          h('span', { class: 'mode' }, 'Set by profile'),
        ),
        h(
          'td',
          { colspan: '2' },
          h('span', { class: 'source' }, gp.treatment.source),
          h('span', { class: 'accepted' }, gp.treatmentRationale),
        ),
      ),
      h(
        'tr',
        null,
        h(
          'th',
          { scope: 'row' },
          h('span', { class: 'char-name' }, 'Composition'),
          h(
            'span',
            { class: 'char-question' },
            'Approximate share of use per role',
          ),
          h('span', { class: 'mode' }, 'Set by profile'),
        ),
        h('td', { colspan: '2' }, h('span', { class: 'accepted' }, weights)),
      ),
    ),
  );
}

// ---------------------------------------------------------------------
// Variations workspace.
// ---------------------------------------------------------------------

interface ControlDef {
  key: keyof GenerationSettings;
  profileKey: CharacteristicKey;
  legend: string;
  options: ScaleValue<string>[];
}

const controls: ControlDef[] = [
  {
    key: 'temperature',
    profileKey: 'temperature',
    legend: 'Temperature',
    options: temperatureScale,
  },
  {
    key: 'chroma',
    profileKey: 'chroma',
    legend: 'Chroma',
    options: chromaScale,
  },
  {
    key: 'lightness',
    profileKey: 'lightness',
    legend: 'Lightness',
    options: lightnessScale,
  },
  {
    key: 'contrast',
    profileKey: 'contrast',
    legend: 'Contrast',
    options: contrastScale,
  },
  {
    key: 'dominantHue',
    profileKey: 'hueFamily',
    legend: 'Dominant hue family',
    options: hueArcs.map((x) => ({ value: x.hue, label: x.label, hint: '' })),
  },
  {
    key: 'hueDiversity',
    profileKey: 'hueDiversity',
    legend: 'Hue diversity',
    options: hueDiversityScale,
  },
];

function inProfile(
  p: AestheticProfile,
  key: CharacteristicKey,
  value: string,
): boolean {
  if (key === 'hueFamily')
    return (p.hueFamily.hues as string[]).includes(value);
  return (p[key].accepted as string[]).includes(value);
}

function variationsSection(
  a: Aesthetic,
  p: GenerationProfile,
  gen: GeneratorState,
): HTMLElement {
  const state: GeneratorState = {
    settings: { ...gen.settings },
    seed: gen.seed,
    selected: gen.selected,
  };
  let candidates: Palette[] = [];

  const output = h('div', { class: 'gen-output' });
  const seedInput = h('input', {
    type: 'text',
    id: 'seed',
    class: 'seed-input',
    value: state.seed ?? '',
    placeholder: 'random',
    spellcheck: false,
    autocomplete: 'off',
  });
  const generateButton = h(
    'button',
    {
      type: 'submit',
      class: 'button-primary',
    },
    state.seed ? 'Generate new variations' : 'Generate variations',
  );

  const form = h(
    'form',
    {
      class: 'gen-controls',
      onsubmit: (e: Event) => {
        e.preventDefault();
        const typed = seedInput.value.trim();
        // A fresh seed unless the person typed a different one.
        state.seed = typed && typed !== state.seed ? typed : randomSeed();
        seedInput.value = state.seed;
        state.selected = 0;
        run(true);
      },
    },
    h(
      'p',
      { class: 'gen-help' },
      'Leave a control on Profile to let variations range across what ' +
        'the profile accepts, or pin a value to steer every variation. ' +
        'Options marked “in profile” are ones the profile accepts.',
    ),
    controls.map((c) => controlFieldset(c, p, state, () => run(false))),
    h(
      'div',
      { class: 'seed-row' },
      h('label', { for: 'seed', class: 'field-label' }, 'Seed'),
      seedInput,
      h(
        'p',
        { class: 'seed-help', id: 'seed-help' },
        'The same seed and settings always give the same variations.',
      ),
    ),
    generateButton,
  );
  seedInput.setAttribute('aria-describedby', 'seed-help');

  function run(focusResults: boolean) {
    if (!state.seed) return;
    candidates = generateCandidates(p, state.settings, state.seed);
    if (state.selected >= candidates.length) state.selected = 0;
    generateButton.textContent = 'Generate new variations';
    replaceHash(detailHash(a.id, state));
    renderOutput();
    if (focusResults) {
      output.querySelector<HTMLElement>('.gen-status')?.focus();
    }
  }

  // Links made before generator version 2 carry no "gen" parameter.
  // Their palettes cannot be reproduced; say so instead of pretending.
  const oldLink =
    gen.seed !== null &&
    (gen.linkVersion === undefined || gen.linkVersion < GENERATOR_VERSION);

  function renderOutput() {
    const selected = candidates[state.selected];
    const parts: Node[] = [];
    if (oldLink) {
      parts.push(
        h(
          'p',
          { class: 'gen-notice', role: 'note' },
          `This link was made with generator version ` +
            `${gen.linkVersion ?? 1}. These are version ` +
            `${GENERATOR_VERSION} palettes for the same seed and settings, ` +
            'so they differ from the original.',
        ),
      );
    }
    parts.push(
      h(
        'p',
        { class: 'gen-status', tabindex: '-1', role: 'status' },
        `${candidates.length} variations from seed `,
        h('strong', { class: 'hex' }, state.seed ?? ''),
        '. ',
        h(
          'button',
          {
            type: 'button',
            class: 'button-link',
            onclick: () => void copyText(location.href),
          },
          'Copy link to these variations',
        ),
      ),
      h(
        'nav',
        { class: 'view-switch', 'aria-label': 'Palette views' },
        h(
          'span',
          { class: 'view-current', 'aria-current': 'page' },
          'Swatches',
        ),
        h(
          'a',
          {
            href: previewHash(a.id, state, 'single'),
            class: 'view-link',
          },
          `Website preview (variation ${state.selected + 1})`,
        ),
        h(
          'a',
          { href: previewHash(a.id, state, 'compare'), class: 'view-link' },
          'Compare all four as websites',
        ),
      ),
      h(
        'fieldset',
        { class: 'candidates' },
        h('legend', { class: 'sr-only' }, 'Choose a variation to inspect'),
        candidates.map((c, i) => candidateOption(c, i)),
      ),
    );
    if (selected) parts.push(inspector(selected));
    output.replaceChildren(...parts);
  }

  function candidateOption(c: Palette, i: number): HTMLElement {
    const checked = i === state.selected;
    const input = h('input', {
      type: 'radio',
      name: 'candidate',
      class: 'sr-only',
      value: String(i),
      checked,
      onchange: () => {
        state.selected = i;
        replaceHash(detailHash(a.id, state));
        renderOutput();
        output.querySelector<HTMLInputElement>(`input[value="${i}"]`)?.focus();
      },
    });
    return h(
      'label',
      { class: checked ? 'candidate selected' : 'candidate' },
      input,
      h(
        'span',
        { class: 'candidate-head' },
        h('span', { class: 'candidate-name' }, `Variation ${i + 1}`),
        checked ? h('span', { class: 'candidate-flag' }, 'Selected') : null,
      ),
      compositionPreview(c),
      h(
        'span',
        { class: 'candidate-swatches', 'aria-hidden': 'true' },
        c.colors.map((s) => h('span', { style: { background: s.hex } })),
      ),
      h('span', { class: 'candidate-summary' }, summary(c.resolved)),
      sr(` Colors: ${c.colors.map((s) => s.hex).join(', ')}.`),
    );
  }

  if (state.seed) queueMicrotask(() => run(false));

  return h(
    'section',
    { class: 'variations', 'aria-labelledby': 'var-title', id: 'variations' },
    h('h2', { id: 'var-title', class: 'section-title' }, 'Generate variations'),
    form,
    output,
  );
}

function summary(r: ResolvedCharacteristics): string {
  const hue = r.dominantHue ? `${arcFor(r.dominantHue).label}-led` : 'Neutral';
  return (
    `${hue}, ${labelFor('hueHarmony', r.hueHarmony).toLowerCase()}, ` +
    `${r.treatment}, ${r.polarity} canvas`
  );
}

function controlFieldset(
  c: ControlDef,
  p: AestheticProfile,
  state: GeneratorState,
  onChange: () => void,
): HTMLElement {
  const name = `control-${c.key}`;
  const current = state.settings[c.key];
  const profileSource =
    c.profileKey === 'hueFamily' ? p.hueFamily.source : p[c.profileKey].source;
  const option = (value: string, label: string, note?: string) => {
    const input = h('input', {
      type: 'radio',
      name,
      value,
      checked: current === value,
      onchange: () => {
        (state.settings as unknown as Record<string, string>)[c.key] = value;
        onChange();
      },
    });
    return h(
      'label',
      { class: 'pill' },
      input,
      h('span', { class: 'pill-label' }, label),
      note ? h('span', { class: 'pill-note' }, note) : null,
    );
  };
  const disabled =
    c.key === 'dominantHue' && p.hueFamily.achromaticOnly
      ? h(
          'p',
          { class: 'control-note' },
          'This profile is achromatic. Pinning a hue adds one that the ' +
            'profile does not describe.',
        )
      : null;
  return h(
    'fieldset',
    { class: 'control' },
    h(
      'legend',
      null,
      c.legend,
      sr('. '),
      h(
        'span',
        {
          class: 'control-question',
        },
        infoFor(c.profileKey).question,
      ),
    ),
    h(
      'div',
      { class: 'pills' },
      option('profile', 'Profile', profileSource),
      c.options.map((o) =>
        option(
          o.value,
          o.label,
          inProfile(p, c.profileKey, o.value) ? 'in profile' : undefined,
        ),
      ),
    ),
    disabled,
  );
}

function inspector(c: Palette): HTMLElement {
  const pinned = new Set(
    (Object.keys(c.settings) as (keyof GenerationSettings)[]).filter(
      (k) => c.settings[k] !== 'profile',
    ),
  );
  const resolvedRows: [string, string, boolean][] = [
    [
      'Temperature',
      labelFor('temperature', c.resolved.temperature),
      pinned.has('temperature'),
    ],
    ['Chroma', labelFor('chroma', c.resolved.chroma), pinned.has('chroma')],
    [
      'Lightness',
      `${labelFor('lightness', c.resolved.lightness)} (` +
        `${c.resolved.polarity} canvas)`,
      pinned.has('lightness'),
    ],
    [
      'Contrast',
      labelFor('contrast', c.resolved.contrast),
      pinned.has('contrast'),
    ],
    [
      'Dominant hue',
      c.resolved.dominantHue
        ? arcFor(c.resolved.dominantHue).label
        : 'None (achromatic)',
      pinned.has('dominantHue'),
    ],
    [
      'Hue diversity',
      labelFor('hueDiversity', c.resolved.hueDiversity),
      pinned.has('hueDiversity'),
    ],
    ['Hue harmony', labelFor('hueHarmony', c.resolved.hueHarmony), false],
    [
      'Neutral dominance',
      labelFor('neutralDominance', c.resolved.neutralDominance),
      false,
    ],
    [
      'Accent strategy',
      labelFor('accentStrategy', c.resolved.accentStrategy),
      false,
    ],
    ['Treatment', c.resolved.treatment, false],
  ];

  return h(
    'section',
    { class: 'inspector', 'aria-labelledby': 'insp-title' },
    h('h3', { id: 'insp-title' }, `Variation ${c.candidateIndex + 1}`),
    h(
      'div',
      { class: 'tiles tiles-generated' },
      c.colors.map((s, i) =>
        swatchTile(s.hex, {
          role: rolesOf(c, i)
            .map((r) => roleLabel[r])
            .join(', '),
          detail: [
            formatOkhsl(s.okhsl),
            h('br'),
            formatOklch(s.oklch),
            h('br'),
            perceptualLabel[s.perceptual],
          ],
        }),
      ),
    ),
    h(
      'div',
      { class: 'insp-columns' },
      h(
        'div',
        null,
        h('h4', null, 'How it was built'),
        h(
          'dl',
          { class: 'built' },
          resolvedRows.map(([k, v, isPinned]) =>
            h(
              'div',
              null,
              h('dt', null, k),
              h(
                'dd',
                null,
                v,
                h(
                  'span',
                  { class: 'built-source' },
                  isPinned ? 'pinned' : 'from profile',
                ),
              ),
            ),
          ),
        ),
      ),
      h(
        'div',
        null,
        h('h4', null, 'Measured against the profile'),
        h(
          'table',
          { class: 'conf-table' },
          h(
            'thead',
            null,
            h(
              'tr',
              null,
              h('th', { scope: 'col' }, 'Characteristic'),
              h('th', { scope: 'col' }, 'Measured'),
              h('th', { scope: 'col' }, 'Result'),
            ),
          ),
          h(
            'tbody',
            null,
            c.conformance.map((r) =>
              h(
                'tr',
                null,
                h('th', { scope: 'row' }, infoFor(r.key).name),
                h('td', null, r.measured),
                h('td', null, statusBadge(r.status)),
              ),
            ),
          ),
        ),
      ),
    ),
    c.notes.length
      ? h(
          'div',
          { class: 'notes' },
          h('h4', null, 'Generator notes'),
          h(
            'ul',
            null,
            c.notes.map((n) => h('li', null, n)),
          ),
        )
      : null,
    h(
      'p',
      { class: 'disclaimer' },
      `Text contrast: ${c.measurement.canvasForegroundRatio.toFixed(1)}:1 ` +
        `on the canvas, ${c.measurement.surfaceForegroundRatio.toFixed(1)}:1 ` +
        'on the surface (WCAG 2; the generator keeps both at 4.5:1 or ' +
        'more). Primary, secondary and accent are not checked as text ' +
        'backgrounds, so this is not a full accessibility check. Accent ' +
        'strategy is measured approximately.',
    ),
  );
}

const roleLabel: Record<PaletteRole, string> = {
  canvas: 'Canvas',
  surface: 'Surface',
  foreground: 'Foreground',
  primary: 'Primary',
  secondary: 'Secondary',
  accent: 'Accent',
};

const perceptualLabel = {
  neutral: 'Neutral',
  tinted: 'Tinted neutral',
  chromatic: 'Chromatic',
};
