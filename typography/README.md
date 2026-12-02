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
npm run fetch -- Inter "Space Mono"   # download fonts into cache/ once
npm run view    # build every project and open dist/index.html
npm run build   # rebuild; refresh the browser to see changes
npm test
npm run typecheck
```

`npm run build -- corpo` builds one project. `fetch` is the only command
that uses the network; `build` fails with the fetch command to run when
a font isn't cached.

Projects that name a palette load its CSS from
`../color_palettes/dist/<palette>/`, so build the palette first.

## Input

Any file named `<name>_typography` in this folder is a project. Lines
are `key: value`; `#` starts a comment.

```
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
family Body: Inter
style Display L: +5 700
style Body M: 0 400
minimum size: ok
static Bricolage Grotesque: yes
fake italic Bricolage Grotesque: blocked
```

The tool never guesses a project decision: if one is missing, the build
stops and lists everything that is.

| Key | Decision |
|---|---|
| `face:` | A typeface, as named on Google Fonts; one line per face |
| `monospace:` | A monospace face for code, or `none` |
| `fallback <face>:` | The face's Modern Font Stacks category |
| `scale:` | Desktop base size and ratio (at 1240px) |
| `scale mobile:` | Mobile base size and ratio (at 360px) |
| `steps:` | Lowest and highest step of the scale |
| `tier:` | `minimum` (5 styles), `default` (9) or `maximum` (15) |
| `family <Family>:` | Which face a family uses, with two or more faces |
| `style <Style>:` | Step and weight, for every style in the tier |
| `italic <Variant>:` | An italic variant (caption, quote) of a style |
| `minimum size: ok` | Confirms the smallest size the styles use |
| `palette:` | Optional; without it pages use neutral colors |

Some fonts trigger a check the file must answer:

- `static <face>: yes|no` when a variable face uses one or two weights.
- `fake italic <face>: allowed|blocked` when a face used by a style
  has no italic.

Overrides replace one rule's result:

| Key | Replaces |
|---|---|
| `lineheight <Style>: 1.6` | The family line height |
| `letterspacing <Style>: -0.02` | Letter spacing 0 (in em) |
| `numerals: tabular everywhere` | Tabular figures only in tables |
| `muted: Label M, Label S` | `--text` for every style |
| `bold: 600` | Bold emphasis at 700 |

`roles.md` defines the families, sizes and tiers.

## Output

`dist/<name>/` holds:

- `fonts.css`: `@font-face` rules for the self-hosted fonts in
  `fonts/` (Latin subset, woff2) and for fallback fonts scaled to match
  them. Load it first.
- `tokens.css`: primitives (`--font-size-00`, `--font-weight-4`,
  `--font-lineheight-1`, `--font-neo-grotesque`) and `--measure` (65ch),
  the paragraph line length that sizing and spacing also read.
- `semantic.css`: four tokens per style (`--headline-m-size`, `-weight`,
  `-lineheight`, `-family`). Components use these.
- `base.css`: element rules and one class per style (`.headline-m`).
- `reference.html`, `blog.html`, `dashboard.html`: specimen pages.

The build prints the smallest text size at both ends, each face's
weights, fallback fonts it had no metrics for, and the preload tags to
put in each page's `<head>`.
