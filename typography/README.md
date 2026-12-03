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

To start one, copy `template.yaml`: it shows every setting in use,
with comments on what each does and which are required.

    cp template.yaml projects/<name>.yaml

Each `projects/<name>.yaml` file is a project. `#` starts a comment.

```yaml
palette: playground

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
styles:            # step weight
  Display L: +5 700
  Body M:            # a group, to add overrides
    step: 0
    weight: 400
    lineheight: 1.6
italics:
  Caption: Body M

minimum size: ok
```

The tool never guesses a project decision: if one is missing, the build
stops and lists everything that is, by where it goes in the file
(`styles.Label S: <step> <weight>`). Unknown keys are errors.

| Key | Decision |
|---|---|
| `faces:` | The typefaces, as named on Google Fonts, in order |
| `monospace:` | A face for code, set up like a face; default `none` |
| `scale:` | Desktop base size and ratio (at 1240px) |
| `scale mobile:` | Mobile base size and ratio (at 360px) |
| `steps:` | Lowest and highest step of the scale |
| `tier:` | `minimum` (5 styles), `default` (9) or `maximum` (15) |
| `families:` | Which face each family uses, with two or more faces |
| `styles:` | Step and weight for every style in the tier, plus overrides |
| `italics:` | Italic variants (caption, quote), each based on a style |
| `minimum size: ok` | Confirms the smallest size the styles use |
| `palette:` | Optional; without it pages use neutral colors |

Under each face (and the monospace face):

| Key | Decision |
|---|---|
| `fallback:` | The face's Modern Font Stacks category |
| `static: yes\|no` | Asked when a variable face uses one or two weights |
| `fake italic: allowed\|blocked` | Asked when a face in use has no italic |

Overrides replace one rule's result. A style written as a group
(`step:`, `weight:`) can add its own:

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

Sizing, spacing and radius read `scale:` and `scale mobile:` with this
tool's `parseProject` (`src/project.ts`), so they can't disagree with
it. Keep that export stable, or update those tools when it changes.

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
