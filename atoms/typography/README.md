# Typography

Turns a short file of typography decisions into design-system CSS and
specimen pages. The method behind it, the 12 typography decisions and
the rules that answer most of them, is worked out in
`pm_app_walkthrough.md`, `eco_critter_walkthrough.md` and
`automotive_blog_walkthrough.md`; the design is in `docs/specs/`.

## Run it

Requires Node 24 or newer, which runs the TypeScript sources directly.

```sh
npm install
npm run fetch -- Inter "Space Mono"   # download fonts into the shared cache
npm run build   # rebuild; refresh the browser to see changes
npm test
npm run typecheck
```

`npm run build -- corpo` builds one example project. Fonts live in the
shared cache, `~/.cache/design-bench/fonts/`. Only fetching uses the
network: when a font isn't cached, `build` fetches it, and if that
fails it says to run `npx design-bench fetch "<Family>"`.

A project can bring its own files for a face instead, such as a
licensed one Google Fonts doesn't have: they go in
`fonts/<slug>/` in the project, where the slug is the face's name in
lowercase with spaces as hyphens. That folder wins over the cache and
is never fetched. File names don't matter; each file's weight and
italic come from the font itself.

Pages use the project's color when `site/stylesheets/color/semantic.css`
exists, so build color first.

## Input

`template.yaml` shows every setting in use, with comments on what
each does and which are required. It is `config/typography.yaml`;
`npx design-bench init` writes it.

Each project's `config/typography.yaml` is its typography. `#` starts
a comment.

```yaml
faces:
  Bricolage Grotesque:
    fallback: rounded-sans
    static: yes
    fake italic: blocked
  Inter:
    fallback: neo-grotesque
monospace: none

scale: 18px 1.5
scale mobile: 16px 1.25
steps: -1 +5

tier: default
families:
  Display: Bricolage Grotesque
  Body: Inter
styles:
  Display L:
    step: +5
    weight: 700
  Body M:
    step: 0
    weight: 400
    lineheight: 1.6  # optional override
italics:
  Caption: Body M

minimum size: ok
```

The tool never guesses a project decision: if one is missing, the build
stops and lists everything that is, by where it goes in the file
(`styles.Label S: <step> <weight>`). Unknown keys are errors.

| Key | Decision |
|---|---|
| `faces:` | The typefaces, in order: Google Fonts or `fonts/<slug>/` |
| `monospace:` | A face for code, set up like a face; default `none` |
| `scale:` | Desktop base size and ratio (at 1240px) |
| `scale mobile:` | Mobile base size and ratio (at 360px) |
| `steps:` | Lowest and highest step of the scale |
| `tier:` | `minimum` (5 styles), `default` (9) or `maximum` (15) |
| `families:` | Which face each family uses, with two or more faces |
| `styles:` | Every style in the tier: `step:`, `weight:` and overrides |
| `italics:` | Italic variants (caption, quote), each based on a style |
| `minimum size: ok` | Confirms the smallest size the styles use |

Under each face (and the monospace face):

| Key | Decision |
|---|---|
| `fallback:` | The face's Modern Font Stacks category |
| `static: yes\|no` | Asked when a variable face uses one or two weights |
| `fake italic: allowed\|blocked` | Asked when a face in use has no italic |

Overrides replace one rule's result. Under a style, after its `step:`
and `weight:`:

| Key, under a style | Replaces |
|---|---|
| `lineheight: 1.6` | The family line height |
| `letterspacing: -0.02` | Letter spacing 0 (in em) |
| `muted: yes` | `--text`, with `--text-muted` |

Two apply to the whole project:

| Key | Replaces |
|---|---|
| `numerals: tabular everywhere` | Tabular figures only in tables |
| `bold: 600` | Bold emphasis at 700 |

Sizing, spacing and radius read `scale:` and `scale mobile:` from
`config/typography.yaml` with this tool's `parseProject`
(`src/project.ts`), so they can't disagree with it. Keep that export
stable, or update those tools when it changes.

`roles.md` defines the families, sizes and tiers.

## Output

`site/stylesheets/typography/` in the project folder holds:

- `fonts.css`: `@font-face` rules for the self-hosted fonts in
  `fonts/` (Latin subset, woff2) and for fallback fonts scaled to match
  them. Load it first.
- `tokens.css`: primitives (`--font-size-00`, `--font-weight-4`,
  `--font-lineheight-1`, `--font-neo-grotesque`) and `--measure` (65ch),
  the paragraph line length that sizing and spacing also read.
- `semantic.css`: four tokens per style (`--headline-m-size`, `-weight`,
  `-lineheight`, `-family`). Components use these.
- `base.css`: element rules and one class per style (`.headline-m`).
- `fonts/`: the font files.

The specimen pages `reference.html`, `blog.html` and `dashboard.html`
are written to `.preview/typography/`.

The build prints the smallest text size at both ends, each face's
weights, fallback fonts it had no metrics for, and the preload tags to
put in each page's `<head>`.
