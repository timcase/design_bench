# Typography Tool Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps
> use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A build tool that turns a `<project>_typography` decision file
into typography CSS and three specimen pages in `dist/<project>/`.

**Architecture:** Mirrors `../color_palettes`. A parser reads the
project file; font facts come from a local font cache; a resolver
applies the method's rules and rejects missing decisions; emitters write
CSS and HTML. `scripts/fetch.ts` is the only code that uses the network.

**Tech Stack:** TypeScript run directly on Node 24, vitest,
`@capsizecss/metrics` (fallback metrics), `@capsizecss/unpack` (web font
metrics, same width method), `fontkit` (axes, features, italics),
`subset-font` (Latin subset, woff2, static instancing).

**Spec:** `docs/specs/2026-11-30-typography-tool-design.md`

## Global Constraints

- Node 24 runs `.ts` directly: `node scripts/build.ts`. No compile step.
- `tsconfig.json` copied from `../color_palettes/tsconfig.json`
  (strict, `allowImportingTsExtensions`, `erasableSyntaxOnly`,
  `verbatimModuleSyntax`), `include: ["src", "scripts", "tests"]`.
- npm scripts: `build`, `fetch`, `test` (`vitest run`), `typecheck`
  (`tsc --noEmit`), `view` (build then `xdg-open dist/index.html`).
- Code lines at most 80 characters.
- The tool never invents a project decision: a missing one stops the
  build and is named in the error.
- `build` never uses the network.
- Commit messages: imperative subject, 50/72, no prefixes like
  `feat:`, no AI attribution.
- Fluid ends: 360px (mobile values) and 1240px (desktop values).
- Family line heights: Display 1.1, Headline 1.2, Title 1.3, Label 1.4,
  Body 1.5. Body weight 400, bold 700, paragraphs 65ch.
- Token names: `--font-<category>`, `--font-size-<n>` (`000`, `00`,
  `0`, `1` …), `--font-weight-<hundreds digit>`,
  `--font-lineheight-<n>` (ascending), `--<family>-<size>-size`,
  `-weight`, `-lineheight`, `-family`.

## Review Focus

1. **Two faces in the same Modern Font Stacks category** (both
   `neo-grotesque`): their family tokens would collide. Expect a build
   error naming both faces. Test in Task 6.
2. **A face that isn't in the cache**: expect an error naming the face
   and telling the user to run `npm run fetch -- "<Face>"`, not a stack
   trace. Test in Task 4.
3. **A category whose fallbacks all lack metrics** (Slab Serif: only
   Roboto Slab has Capsize metrics, and it is the web font itself):
   expect a stack of the web font and the generic, plus a warning
   listing the dropped fonts. Test in Task 5.
4. **`palette:` names a palette that hasn't been built**: expect an
   error saying to run `npm run build` in `../color_palettes`. Test in
   Task 9.
5. **A style weight the face can't provide** (Open Sans 900, range
   300-800): expect an error naming the style, face and range. Test in
   Task 6.

---

### Task 1: Scaffold and role vocabulary

**Files:**
- Create: `package.json`, `tsconfig.json`, `.gitignore`
  (`node_modules/`, `cache/`, `dist/`), `roles.md` (copy of
  `~/Downloads/typography_semantic_roles.md`), `src/roles.ts`
- Test: `tests/roles.test.ts`

**Interfaces:**
- Produces:
  - `type Family = 'Display' | 'Headline' | 'Title' | 'Body' | 'Label'`
  - `type Size = 'L' | 'M' | 'S'`
  - `type StyleName = \`${Family} ${Size}\``
  - `type Tier = 'minimum' | 'default' | 'maximum'`
  - `const TIERS: Record<Tier, StyleName[]>`
  - `const FAMILY_LINE_HEIGHT: Record<Family, number>`
  - `function familyOf(style: StyleName): Family`
  - `function styleSlug(style: StyleName): string` (`'title-m'`)

- [ ] **Step 1:** `git init`; write `package.json` with the scripts in
  Global Constraints and the dependencies in Tech Stack; copy the
  palette's `tsconfig.json`; `npm install`.
- [ ] **Step 2: Write the failing test** `tests/roles.test.ts`:
  - `TIERS.maximum` has 15 styles, `TIERS.default` 9, `TIERS.minimum` 5.
  - `TIERS.minimum` equals `['Headline L', 'Headline M', 'Body M',
    'Body S', 'Label M']` (order irrelevant).
  - Every minimum style is in default; every default style is in
    maximum.
  - `TIERS.default` has no `Title` style and no `Display S`, `Body L`,
    `Label L`.
  - `FAMILY_LINE_HEIGHT.Display === 1.1`, `Body === 1.5`.
  - `styleSlug('Headline M') === 'headline-m'`.
- [ ] **Step 3:** Run `npm test`. Expected: FAIL, module not found.
- [ ] **Step 4:** Implement `src/roles.ts`.
- [ ] **Step 5:** Run `npm test` and `npm run typecheck`. Expected: PASS.
- [ ] **Step 6:** Commit: `Add the role vocabulary and project scaffold`.

### Task 2: Project file parser

**Files:**
- Create: `src/project.ts`
- Test: `tests/project.test.ts`

**Interfaces:**
- Consumes: `StyleName`, `Tier`, `Family` from Task 1.
- Produces:
  ```ts
  interface Project {
    name: string;
    palette: string | null;
    faces: string[];
    monospace: string | null | undefined; // undefined = not answered
    fallback: Record<string, string>;     // face -> category slug
    scale?: { base: number; ratio: number };   // px, desktop
    mobile?: { base: number; ratio: number };  // px
    steps?: { low: number; high: number };
    tier?: Tier;
    family: Partial<Record<Family, string>>;
    styles: Partial<Record<StyleName, { step: number; weight: number }>>;
    italic: Record<string, StyleName>;    // variant -> base style
    minimumOk: boolean | undefined;
    static: Record<string, boolean>;
    fakeItalic: Record<string, 'allowed' | 'blocked'>;
    overrides: {
      lineheight: Partial<Record<StyleName, number>>;
      letterspacing: Partial<Record<StyleName, number>>;
      numerals?: 'everywhere' | 'data' | 'proportional';
      muted: StyleName[];
      bold?: number;
    };
  }
  class ProjectError extends Error { line: number }
  function parseProject(name: string, text: string): Project
  function projectFiles(dir: URL): { name: string; path: URL }[]
  ```
  `parseProject` checks syntax only; completeness is Task 6's job.

- [ ] **Step 1: Write the failing tests**:
  - Parsing the spec's Eco-Critter example (copy it into the test)
    gives `faces: ['Bricolage Grotesque', 'Inter']`, `monospace: null`,
    `scale: { base: 18, ratio: 1.5 }`, `mobile: { base: 16, ratio:
    1.25 }`, `steps: { low: -1, high: 5 }`, `tier: 'default'`,
    `styles['Label S']` `{ step: -1, weight: 500 }`,
    `static['Bricolage Grotesque'] === false`,
    `fakeItalic['Bricolage Grotesque'] === 'blocked'`.
  - `italic Caption: Body M` gives `italic.Caption === 'Body M'`.
  - `numerals: tabular everywhere` gives `overrides.numerals ===
    'everywhere'`; `muted: Label M, Label S` gives both styles.
  - Comments and blank lines are ignored; `palette:` absent gives
    `null`.
  - `style Body Q: 0 400` throws `ProjectError` with `line` set.
  - An unknown key (`colour: red`) throws `ProjectError` naming it.
  - `projectFiles` finds `*_typography` files and names them by prefix.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `src/project.ts`. Keys are matched
  case-sensitively as written in the spec's Input file section.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `Parse typography project files`.

### Task 3: Fluid type scale

**Files:**
- Create: `src/scale.ts`
- Test: `tests/scale.test.ts`

**Interfaces:**
- Produces:
  - `const MIN_VW = 360`, `const MAX_VW = 1240`
  - `function stepName(step: number): string` (`-2 -> '000'`,
    `-1 -> '00'`, `0 -> '0'`, `3 -> '3'`)
  - `function fluidSize(mobile: {base: number; ratio: number},
    desktop: {base: number; ratio: number}, step: number):
    { mobile: number; desktop: number; css: string }`

- [ ] **Step 1: Write the failing tests** (`css` strings exactly):
  - corpo step -2 (`16/1.125`, `16/1.2`):
    `clamp(0.6944rem, 0.8293rem - 0.174vw, 0.7901rem)`
  - corpo step 0: `clamp(1rem, 1rem + 0vw, 1rem)`
  - eco step 5 (`16/1.25`, `18/1.5`):
    `clamp(3.0518rem, 0.8054rem + 9.984vw, 8.543rem)`, `desktop`
    within 0.01 of 136.69
  - eco step -1: `clamp(0.75rem, 0.8205rem - 0.0909vw, 0.8rem)`
  - automotive step -2 (`16/1.25`, `18/1.333`):
    `clamp(0.6331rem, 0.6428rem - 0.0125vw, 0.64rem)`
  - `stepName(-2) === '000'`, `stepName(-1) === '00'`
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Utopia method: slope = (desktop - mobile)
  / (1240 - 360); intercept = mobile - slope * 360; rem = px / 16;
  numbers to 4 decimals with trailing zeros removed; the clamp's first
  and last values are the smaller and larger end; a negative slope is
  written `- 0.174vw`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `Calculate the fluid type scale`.

### Task 4: Font cache and font facts

**Files:**
- Create: `src/fonts.ts`, `scripts/fetch.ts`
- Create: `tests/fixtures/` holding `InterVariable.woff2`,
  `InterVariable-Italic.woff2` (from `https://rsms.me/inter/font-files/`)
  and `SpaceMono-Regular.ttf` (Google Fonts), each in a folder named
  like the cache (`tests/fixtures/inter/`, `tests/fixtures/space-mono/`)
- Test: `tests/fonts.test.ts`

**Interfaces:**
- Produces:
  ```ts
  interface Metrics {
    unitsPerEm: number; ascent: number; descent: number;
    lineGap: number; xHeight: number; xWidthAvg: number;
  }
  interface FontFacts {
    family: string;
    upright: URL;               // variable or regular file
    italic: URL | null;
    statics: Record<number, URL>; // weight -> file, static families
    axes: Record<string, { min: number; max: number }>;
    features: string[];
    metrics: Metrics;
  }
  function faceSlug(family: string): string   // 'space-mono'
  async function readFacts(family: string, cacheDir: URL):
    Promise<FontFacts>
  class MissingFontError extends Error {}
  ```
  Cache layout: `cache/<slug>/` with the downloaded files and the
  family's `METADATA.pb`.

- [ ] **Step 1: Write the failing tests** against `tests/fixtures/`:
  - Inter: `axes.wght` `{ min: 100, max: 900 }`, `axes.opsz`
    `{ min: 14, max: 32 }`, `italic` not null, `features` includes
    `tnum` and `zero` and not `smcp`, `metrics.xWidthAvg === 978`,
    `metrics.xHeight / metrics.unitsPerEm` within 0.001 of 0.546.
  - Space Mono: `axes` empty, `statics[400]` set.
  - `readFacts('Nonexistent Sans', fixtures)` rejects with
    `MissingFontError` whose message contains
    `npm run fetch -- "Nonexistent Sans"` (Review Focus 2).
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `readFacts` with fontkit (axes, features
  from GSUB, italic file detection) and `@capsizecss/unpack`
  `fromFile` (metrics, so `xWidthAvg` uses Capsize's weighting).
  Implement `scripts/fetch.ts <Family>...`: find the family in
  `github.com/google/fonts` under `ofl/`, `apache/` or `ufl/` by
  lowercase name without spaces, read `METADATA.pb`, download the
  listed files into `cache/<slug>/`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Then run
  `npm run fetch -- Inter "Space Mono" "Bricolage Grotesque" "Roboto
  Slab" "Open Sans"` and check five folders exist in `cache/`.
- [ ] **Step 5:** Commit: `Cache fonts and read their facts`.

### Task 5: Adjusted fallbacks

**Files:**
- Create: `src/stacks.ts`, `src/fallbacks.ts`
- Test: `tests/fallbacks.test.ts`

**Interfaces:**
- Consumes: `Metrics` (Task 4).
- Produces:
  - `const STACKS: Record<string, { fonts: string[]; generic: string }>`
    keyed by slug (`neo-grotesque`, `rounded-sans`, `slab-serif`,
    `monospace-code`, … all 15 Modern Font Stacks categories; fonts
    exclude generic keywords such as `ui-rounded`, `system-ui`)
  - `function adjust(web: Metrics, fallback: Metrics):
    { sizeAdjust: number; ascent: number; descent: number;
      lineGap: number }` (percentages, 2 decimals)
  - `interface FallbackFace { name: string; local: string[];
    sizeAdjust: number; ascent: number; descent: number;
    lineGap: number }`
  - `function fallbacksFor(face: string, category: string,
    web: Metrics): { faces: FallbackFace[]; dropped: string[];
    stack: string[] }` (`stack` = web face, adjusted names, generic)

- [ ] **Step 1: Write the failing tests**:
  - Inter metrics (`2048, 1984, -494, 0, 1118, 978`) against Roboto:
    `{ sizeAdjust: 107.35, ascent: 90.24, descent: 22.47, lineGap: 0 }`.
  - `fallbacksFor('Inter', 'neo-grotesque', inter)`: `faces` names
    include `Inter Fallback Arial` with `local` containing `Arial` and
    `ArialMT`; `dropped` includes `Arial Nova` and `Nimbus Sans`;
    `stack` starts with `Inter` and ends with `sans-serif`; the face
    itself (`Inter`) is never its own fallback.
  - `fallbacksFor('Roboto Slab', 'slab-serif', m)`: `faces` empty,
    `stack` is `['Roboto Slab', 'serif']`, `dropped` non-empty
    (Review Focus 3).
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Formulas (Capsize/Fontaine):
  `sizeAdjust = (web.xWidthAvg / web.unitsPerEm) /
  (fb.xWidthAvg / fb.unitsPerEm)`; ascent, descent, lineGap =
  `web.x / (web.unitsPerEm * sizeAdjust)` with descent as a positive
  value. Fallback metrics from `@capsizecss/metrics`'
  `entireMetricsCollection`, keyed by camelCase family name; a font
  without an entry is dropped. `local()` uses the entry's `familyName`
  and `postscriptName`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `Adjust fallback fonts to the web fonts`.

### Task 6: Resolve the system

**Files:**
- Create: `src/system.ts`
- Test: `tests/system.test.ts`

**Interfaces:**
- Consumes: Tasks 1-5.
- Produces:
  ```ts
  interface FaceSystem {
    family: string; facts: FontFacts; category: string;
    token: string;              // '--font-neo-grotesque'
    weights: number[];          // ascending
    static: boolean;
    italic: 'real' | 'blocked' | 'allowed';
    fallbacks: ReturnType<typeof fallbacksFor>;
    preload: boolean;
  }
  interface ResolvedStyle {
    name: StyleName; slug: string; face: string; step: number;
    weight: number; lineHeight: number; letterSpacing: number;
    muted: boolean;
  }
  interface System {
    project: Project;
    faces: FaceSystem[];       // monospace last, if any
    bodyFace: string;
    sizes: { step: number; name: string; mobile: number;
             desktop: number; css: string }[];
    lineHeights: number[];     // ascending, used values only
    styles: ResolvedStyle[];
    variants: { name: string; base: StyleName }[];
    numerals: 'everywhere' | 'data' | 'proportional';
    smallest: { mobile: number; desktop: number };
    warnings: string[];
  }
  class MissingDecisionError extends Error { missing: string[] }
  function resolveSystem(project: Project,
    facts: Map<string, FontFacts>): System
  ```

- [ ] **Step 1: Write the failing tests** with an Eco-Critter project
  and fixture-like facts (build `FontFacts` objects in the test;
  Bricolage: `wght 200-800`, `opsz 12-96`, no italic):
  - Inter weights `[400, 500, 700]` (styles plus bold); Bricolage
    weights `[400, 700]`.
  - `lineHeights` `[1.1, 1.2, 1.4, 1.5]`; `Display L` line height 1.1.
  - `smallest` `{ mobile: 12.8, desktop: 12 }` (within 0.01).
  - Removing `static Bricolage Grotesque:` throws
    `MissingDecisionError` whose `missing` names it (two weights
    triggers the check).
  - Removing `fake italic Bricolage Grotesque:` throws likewise.
  - Removing `style Label S:` throws; adding `style Title M: 1 500`
    throws (outside the tier).
  - `italic Caption: Headline S` with Bricolage blocked throws.
  - Removing `minimum size: ok` throws; with two or more faces,
    removing `family Body:` throws.
  - Two faces with the same fallback category throw an error naming
    both (Review Focus 1).
  - A style weight outside the face's range (Open Sans 900, range
    300-800) throws naming style, face and range (Review Focus 5).
  - `numerals` is `'data'` by default, `'everywhere'` with the
    override.
  - All missing decisions are reported together, not one at a time.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the rules in the spec's Rules section.
  Trigger conditions: `static` when a face's derived weights number 1
  or 2 and the face is variable; `fake italic` when a face used by a
  style has no italic file. Bold (700, or the override) is added to the
  body face's weights. `preload` is true for every face used by a
  style. Letter spacing is 0 unless overridden.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `Apply the typography rules to a project`.

### Task 7: CSS output

**Files:**
- Create: `src/css.ts`
- Test: `tests/css.test.ts`

**Interfaces:**
- Consumes: `System` (Task 6).
- Produces: `emitFontsCss(s: System): string`,
  `emitTokensCss(s: System): string`,
  `emitSemanticCss(s: System): string`,
  `emitBaseCss(s: System): string`,
  `fontFileName(face: FaceSystem, weight: number | 'variable',
  italic: boolean): string` (`'inter-variable.woff2'`,
  `'bricolage-grotesque-700.woff2'`, `'inter-variable-italic.woff2'`)

- [ ] **Step 1: Write the failing tests** on the Eco-Critter system:
  - tokens: `--font-neo-grotesque:` lists `Inter`, then
    `"Inter Fallback Roboto"`, ends `sans-serif`;
    `--font-size-00:` equals Task 3's eco step -1 string;
    `--font-weight-5: 500`; `--font-lineheight-0: 1.1`.
  - semantic: `--headline-m-size: var(--font-size-2)`,
    `--headline-m-weight: var(--font-weight-4)`,
    `--headline-m-lineheight: var(--font-lineheight-1)`,
    `--headline-m-family: var(--font-rounded-sans)`; 36 declarations
    for 9 styles.
  - fonts: two `@font-face` rules for Bricolage (400, 700, static
    files) with `font-display: swap`; Inter variable with
    `font-weight: 100 900`; an Inter italic rule; a fallback rule with
    `size-adjust: 107.35%` for Roboto.
  - base: `.display-l` sets `text-wrap: balance`; `.body-m` sets
    `text-wrap: pretty`; `.caption` sets `font-style: italic` and the
    Body M tokens; the Bricolage rule sets `font-synthesis: none`;
    `table` and `.tabular` set `font-variant-numeric: tabular-nums`;
    `body` sets `overflow-wrap: anywhere`; `p` sets `max-width: 65ch`;
    `strong, b` set `font-weight: var(--font-weight-7)`.
  - Every line of every output is at most 80 characters.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Header comments follow the palette files'
  style (what the file is, what it needs, "Generated by
  scripts/build.ts. Do not edit."). Styles use `--text`; `muted`
  styles use `--text-muted`. `code, pre, kbd` get the monospace family
  and `font-size-adjust` of the body face's x-height ratio (3 decimals)
  when the project has a monospace face.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `Write the typography CSS`.

### Task 8: Specimen pages

**Files:**
- Create: `src/pages.ts`, `src/sample.ts` (shared sample content)
- Test: `tests/pages.test.ts`

**Interfaces:**
- Consumes: `System`, `fontFileName` (Task 7).
- Produces: `renderReference(s: System): string`,
  `renderBlog(s: System): string`, `renderDashboard(s: System):
  string`, `renderIndex(names: string[]): string`,
  `pickStyle(s: System, prefs: StyleName[]): StyleName`

- [ ] **Step 1:** Read `../color_palettes/dist/corpo/swatches.html` and
  `../color_palettes/templates/dashboard.html` for structure and look.
- [ ] **Step 2: Write the failing tests**:
  - `pickStyle` returns the first preference the project has, and the
    project's Body M when none match.
  - Blog for the automotive project (Minimum tier) uses no class
    outside its five styles.
  - Every page links `fonts.css`, `tokens.css`, `semantic.css`,
    `base.css`, and has one `<link rel="preload" as="font">` per face
    with `preload` true.
  - With `palette: corpo`, pages link
    `../../../color_palettes/dist/corpo/tokens.css` and `semantic.css`;
    without a palette they define `--text`, `--text-muted`,
    `--background`, `--surface-1` inline.
  - Reference lists every style with its four token names and its
    sizes at 360px and 1240px.
  - Dashboard contains a `<table>` whose numeric cells are
    right-aligned.
- [ ] **Step 3:** Run `npm test`. Expected: FAIL.
- [ ] **Step 4:** Implement. Element preferences (first available
  wins): article and page title Display M, Display L, Headline L;
  section heading Headline M, Headline L; subsection Headline S,
  Title L, Headline M; paragraph Body M; standfirst Body L, Body M;
  metadata Body S, Label S, Body M; control label Label M, Label L;
  table header Title M, Label M; table cell Body S, Body M; caption and
  quote use the project's variants when present, else Body S and
  Body M. Sample text: an automotive-neutral article (about 400 words,
  with a list, emphasis and a quote) and a dashboard with a page title,
  four metric cards, a filter row and a 6-row table with dates and
  amounts.
- [ ] **Step 5:** Run `npm test`. Expected: PASS.
- [ ] **Step 6:** Commit: `Render the specimen pages`.

### Task 9: Build script and the three projects

**Files:**
- Create: `scripts/build.ts`, `corpo_typography`,
  `eco_critter_typography`, `automotive_blog_typography`, `README.md`
- Test: `tests/build.test.ts`

**Interfaces:**
- Consumes: everything above.
- Produces: `async function buildProject(p: Project, opts:
  { cacheDir: URL; distDir: URL; paletteDir: URL }):
  Promise<{ warnings: string[] }>`; `scripts/build.ts [names...]`.

- [ ] **Step 1: Write the failing tests** (`buildProject` into a temp
  dir with `cacheDir` = `tests/fixtures/`):
  - A one-face Inter project writes `fonts.css`, `tokens.css`,
    `semantic.css`, `base.css`, `reference.html`, `blog.html`,
    `dashboard.html` and `fonts/inter-variable.woff2`.
  - `palette: missing` rejects with a message containing
    `npm run build` and `color_palettes` (Review Focus 4).
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Fonts go through `subset-font` with
  `targetFormat: 'woff2'` and Latin text (U+0000-00FF plus common
  punctuation U+2000-206F, U+20AC, U+2122); static faces are instanced
  per weight with `variationAxes: { wght: <weight> }`. The script
  builds all projects or those named, writes `dist/index.html`, prints
  per project the smallest used size at both ends, each face's weights,
  dropped fallbacks and the preload `<link>` snippet, and exits 1 on
  any error with the error message only.
- [ ] **Step 4:** Write the three project files from the spec's
  "Projects to ship" and the walkthrough records
  (`pm_app_walkthrough.md`, `eco_critter_walkthrough.md`,
  `automotive_blog_walkthrough.md`). Corpo: `scale: 16px 1.2`,
  `scale mobile: 16px 1.125`, `steps: -2 +7`, `tier: maximum`,
  `monospace: Space Mono`, `muted: Label M, Label S`,
  `numerals: tabular everywhere`, styles and weights from its Decision
  7 table.
- [ ] **Step 5:** Run `npm test`, `npm run typecheck`, then
  `npm run build`. Expected: tests pass; build writes three projects
  and `dist/index.html`; no errors.
- [ ] **Step 6:** Open `dist/eco_critter/blog.html` in headless Chrome
  and check computed styles: the article title's `font-family` starts
  with `"Bricolage Grotesque"`, a paragraph is `font-size: 18px` at a
  1240px window, `max-width` is 65ch, and `document.fonts` reports the
  web fonts loaded. Repeat for `dist/automotive_blog/dashboard.html`
  (Roboto Slab headline, Open Sans table cells with
  `font-variant-numeric: tabular-nums`).
- [ ] **Step 7:** Write `README.md` in the palette README's style:
  run commands, input file format with the key table, overrides,
  output files.
- [ ] **Step 8:** Commit: `Build projects, pages and the three
  examples`.
