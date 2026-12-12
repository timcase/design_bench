# Typography Tool: Design

## Intent

Turn the typography method worked out in three walkthroughs
(`pm_app_walkthrough.md`, `eco_critter_walkthrough.md`,
`automotive_blog_walkthrough.md`) into a build tool for the user's
design system. The user is the only user.

The method splits typography into:

- **Project decisions** that only the user can make (13, plus
  checks that some fonts trigger).
- **Rules** that answer everything else by default.
- **Font facts** read from the font files.

The tool takes the decisions from a file, reads the fonts, applies the
rules, and produces the CSS that implements the type system plus
specimen pages that show it.

## Goals

- One plain-text input file per project; one command builds it.
- Output per project in `dist/<project>/`: CSS and three specimen pages.
- Every rule from the walkthroughs applied in one place, in code.
- Specimen pages that show the type in the project's palette colors
  when the project names a palette.
- Rebuild the three walkthrough projects (corpo, eco_critter,
  automotive_blog) from input files.

## Non-goals

- Asking questions interactively. Working out the answers happens in
  conversation; the tool takes the file.
- Choosing colors. Colors come from the palette project.
- Link styling. Links are a separate design-system component.
- Mapping HTML elements or components to styles (for example which
  style `<h1>` gets).
- Combining with the palette into one build (possible later).

## Anti-goals

- **The tool must never invent a project decision.** If the file is
  missing one, or a font triggers a check the file doesn't answer, the
  build stops and names what's missing. Rules supply defaults; project
  decisions never get defaults.
- No network access during a normal build. Fonts and metrics are
  fetched once into a local cache.

## Constraints

- Mirror `../color_palettes`: TypeScript run directly by Node 24
  (`node scripts/build.ts`), vitest for tests, `tsc --noEmit` for type
  checks, `npm run build` / `npm run view` / `npm test`.
- Colors come from `../color_palettes/dist/<palette>/tokens.css` and
  `semantic.css`, which must be built first. Text colors used:
  `--text`, `--text-muted`, `--background`, `--surface-1`.
- Role vocabulary: `~/Downloads/typography_semantic_roles.md` (five
  families in L, M, S; tiers Minimum 5, Default 9, Maximum 15). Copy it
  into this folder as the tool's reference.
- Lines in code no longer than 80 characters.

## Approaches considered

- **A. Separate typography project mirroring the palette tool.**
  Picked. Independent, same conventions the user knows; the font work
  (Capsize metrics, font parsing) is native to Node.
- **B. Fold typography into `color_palettes`.** One build, but turns a
  focused color tool into a larger one and restructures working code.
  A can move into B later without rewriting the typography logic.
- **C. Ruby script.** The user's usual script language, but departs
  from the palette tool's TypeScript conventions, and the font tooling
  is JavaScript or Python.

## Input file

A file named `<project>_typography` in this folder is a project, like
`<name>_palette`. Plain lines of `key: value`; `#` starts a comment.
Proposed format (Claude's call; the builder may refine the syntax but
not the content):

```
# Eco-Critter Chronicles
palette: playground

face: Bricolage Grotesque
face: Inter
monospace: none
fallback Bricolage Grotesque: rounded-sans
fallback Inter: neo-grotesque

scale: 18px 1.5
scale mobile: 16px 1.25
steps: -1 +5

tier: default
family Display: Bricolage Grotesque
family Headline: Bricolage Grotesque
family Body: Inter
family Label: Inter

style Display L: +5 700
style Display M: +4 700
style Headline L: +3 400
style Headline M: +2 400
style Headline S: +1 400
style Body M: 0 400
style Body S: -1 400
style Label M: 0 500
style Label S: -1 500

minimum size: ok

# Font-triggered checks
static Bricolage Grotesque: no
fake italic Bricolage Grotesque: blocked
```

Decisions (all required unless marked):

| # | Key | Notes |
|---|---|---|
| 1 | `face:` (one or more) | Family names as on Google Fonts |
| 2 | `monospace:` | `none` or a family name |
| 3 | `fallback <face>:` | A Modern Font Stacks category slug |
| 4-5 | `scale:` | Desktop base and ratio |
| 6 | `steps:` | Lowest and highest step |
| 7 | `scale mobile:` | Mobile base and ratio |
| 8 | `tier:` | `minimum`, `default`, or `maximum` |
| 9 | `family <Family>:` | Required when there are two or more faces |
| 10-11 | `style <Name>:` | Step and weight for every style in the tier |
| 12 | `italic <Variant>: <Style>` | Only if styles use italics (caption, quote) |
| 13 | `minimum size: ok` | Confirms the smallest used step |
| — | `palette:` | Optional; omit for neutral pages |

Font-triggered checks (required only when triggered):

- `static <face>: yes|no` when a face uses one or two weights.
- `fake italic <face>: allowed|blocked` when a face has no italic file
  and italics can appear in it.

Overrides (optional, each replaces one rule's result):

- `lineheight <Style>: <n>`
- `letterspacing <Style>: <em>`
- `numerals: tabular everywhere|tabular in data|proportional`
- `muted: <Style>, <Style>` (styles that default to `--text-muted`)
- `bold: <weight>`

## Rules (applied by the tool)

Consolidated from the three runs; superseded rules removed.

**Typefaces (1)**
- Default to variable; use static only when the `static` check says
  yes.
- Self-host every font. Latin subset.
- Fallbacks: candidates from the face's Modern Font Stacks category;
  drop fonts with no available metrics; adjust every remaining one
  with the Capsize method (`size-adjust`, `ascent-override`,
  `descent-override`, `line-gap-override` in a local `@font-face`
  named `<Face> Fallback <Font>`, both family and PostScript names in
  `local()`); the stack lists the adjusted names, then the category's
  generic.
- Load a face's real italic when italics can appear in it and the file
  exists; otherwise apply the `fake italic` answer
  (`font-synthesis: none` when blocked).
- Monospace, when present: Modern Font Stacks Monospace Code fallbacks;
  `font-size-adjust` set to the body face's x-height ratio, measured
  from the file; used for `code`, `pre`, `kbd`.

**Scale (2)**
- Exact calculated sizes, never rounded.
- Fluid between 360px (mobile values) and 1240px (desktop values)
  with `clamp()`, Utopia method; min and max swapped where the mobile
  value is larger.
- Step names: `000`, `00` for -2, -1; `0` to `n` above.

**Weights (3)**
- Body 400. Bold emphasis (`strong`, `b`) 700 in the body face.
- Each face's weight set is derived from the styles plus bold.
  Warn if a face ends up outside 2 to 4 weights.

**Line height (4)**
- Per family: Display 1.1, Headline 1.2, Title 1.3, Label 1.4,
  Body 1.5.

**Letter spacing (5)**
- Optical sizing on where the face has an `opsz` axis; letter spacing
  0 everywhere. Tightening is an override.

**Color (6)**
- Out of scope. Styles use `--text`; `muted:` styles use
  `--text-muted`.

**Roles (7)**
- Styles come from the tier. Every style in the tier needs a `style`
  line; styles outside it are rejected.

**Layout (8)**
- Paragraphs max 65ch. Left aligned. Display, Headline and Title
  `text-wrap: balance`; Body `text-wrap: pretty`. `hyphens: manual`.
  Wrap, don't truncate. Line clamping allowed, not default.
  `overflow-wrap: anywhere` on body.
- Right-aligned numeric columns: applied by people; the dashboard
  specimen demonstrates it.

**Treatment (9)**
- Sentence case. No all caps. Acronyms as normal capitals.
- Italics only in content unless `italic` variants are given; a
  variant is its base style plus `font-style: italic`.

**Numerals and features (10)**
- Tabular figures in data contexts only: `table` and a `.tabular`
  class. Proportional elsewhere.
- No `zero` or `ss02`. Other OpenType features at font defaults.

**Accessibility (11)**
- Sizes in rem. No localization. WCAG AA.
- Minimum-size check: the build reports the smallest used size at both
  ends; the file's `minimum size: ok` confirms it.

**Tokens and files (12)**
- Primitives: `--font-<category>` families, `--font-size-<n>`,
  `--font-weight-<n>` (hundreds digit), `--font-lineheight-<n>`
  (numbered in ascending order).
- Semantic: four tokens per style, `--<family>-<size>-size`, `-weight`,
  `-lineheight`, `-family`.
- `font-display: swap`. Preload the upright file of each face used in
  styles (as `<link>` tags in the specimen pages and in a snippet in
  the build output).

## Output

Per project in `dist/<project>/`:

- `fonts.css`: web font `@font-face` rules and adjusted fallbacks.
- `tokens.css`: primitives.
- `semantic.css`: semantic style tokens.
- `base.css`: element rules and one class per style (`.headline-m`).
- `fonts/`: the self-hosted font files (woff2, Latin subset).
- `reference.html`: the type system as a design-system reference,
  the typography counterpart to the palette's `swatches.html`: every
  style with its tokens and resolved values at both ends, the scale,
  faces, weights and fallbacks.
- `blog.html`: a sample article (headlines, paragraphs, emphasis, a
  caption and quote if the project defines them, lists).
- `dashboard.html`: a sample dense UI (labels, a data table with
  right-aligned tabular numbers, metadata, small text).

`dist/index.html` links every project's pages. Pages load the palette
CSS when `palette:` is set, otherwise use neutral black on white. The
blog and dashboard use the same sample content for every project so
projects compare side by side.

The build also prints a summary: smallest used size at both ends,
weight set per face, fallbacks dropped for lack of metrics.

## Font cache

Fonts are fetched once from the Google Fonts repository
(`github.com/google/fonts`) into a local cache folder, converted to
woff2 and subset to Latin. Fallback metrics come from
`@capsizecss/metrics`; web font metrics are read from the cached files.
A `fetch` command refreshes the cache; `build` never touches the
network and fails with a clear message if a font isn't cached.

## Projects to ship

Input files reproducing the three walkthroughs:

- `corpo_typography`: palette `corpo`; Inter and Space Mono; scale
  16px 1.2 (mobile 16px 1.125), steps -2 to +7; tier maximum; styles,
  weights and line heights as recorded; `muted: Label M, Label S`;
  `numerals: tabular everywhere`.
- `playground_typography` (Eco-Critter): palette `playground`;
  Bricolage Grotesque static; `italic Caption: Body M`,
  `italic Quote: Body M`.
- `automotive_blog_typography`: no palette; as recorded; both faces
  static; Roboto Slab fake italics blocked.

## Calls made in review (Claude's)

- Sample content maps each element to a preferred style with
  fallbacks, so pages work in every tier: for example the article
  title uses Display M, else Headline L. Elements use only styles the
  project has.
- Without a palette, pages define `--text`, `--text-muted`,
  `--background` and `--surface-1` as neutral values themselves.
- `reference.html` should follow the look and structure of the
  palette's `swatches.html`; the builder reads it first.
- An `italic` variant whose base style's face has no italic file and
  blocked faking stops the build.
- Blog and dashboard pages use palette role colors (requested after
  the build): `--primary-text` kicker, `--primary-surface` photo and
  cards, `--primary` quote rule and table header line, status colors
  for a dashboard Status column. Pages without a palette define
  neutral fallbacks for these tokens.
- A `minimum size:` answer other than `ok` stops the build: the fix
  belongs in the scale or the styles.

## Left to the builder

- Exact input syntax details and error messages.
- Libraries for parsing fonts, subsetting and woff2 conversion.
- Page layout and visual design of the specimens, within the content
  listed above.
- Test coverage, following the palette project's style.
