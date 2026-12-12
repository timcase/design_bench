# Color palettes

Turns a handful of brand colors into design-system color primitives:
tonal scales that a design system's tokens can draw from, in light and
dark mode, with text contrast built into the step numbers.

## Run it

Requires Node 24 or newer, which runs the TypeScript sources directly.

```sh
npm install
npm run view    # build every example and open dist/index.html
npm run build   # rebuild; refresh the browser to see changes
npm test        # run the checks
npm run typecheck
```

`npm run build -- corpo` builds one example. `STATUS_MINIMUMS=off npm run
build` builds without the status colors' minimum saturation, for
comparison.

## Input

`template.yaml` shows every setting in use, with comments on what each
does and which are required. It is the starter `config/color.yaml`;
`npx design-bench init` writes it into a new project.

A project's `config/color.yaml` is its palette. Quote hex values: `#`
starts a comment in YAML.

```yaml
# Corporate brand
colors:
  - navy: "#142C48"
  - "#355B7C"
white: "#FAFAF7"
black: "#121212"
roles:
  primary: navy
categories: [navy, denim]
```

`colors` lists the brand colors, in order: the first sets the neutral's
hue, and categories follow this order unless `categories` says
otherwise. Each color's name becomes its token name (`--color-navy-60`).

Write a color as `name: "#hex"` to name it, or as a bare `"#hex"`.
Colors without a name are named automatically from a list of about 75
plain names (`navy`, `coral`, `fog`, `fern` …) in `src/names.ts`: each
takes the closest unused name by perceived color. Names stay the same
when a color is tweaked slightly, and never clash with the generated
scales (`red`, `green`, `amber`, `blue`, `purple`, `neutral`). The build
prints the names it chose, ready to paste into the palette file to lock
them, and warns when a name is a weak match for its color.

`white` and `black` set the two ends every scale runs between. Without
them, white is `#ffffff` and black `#000000`. They cannot be used as
color names.

Each entry under `roles` gives a scale a job in the semantic tokens
(see below). The scale can be a brand color or a generated scale
(`accent: purple`). A brand color can also be given by its hex
(`primary: "#142C48"`), so a role works without naming the color;
`categories` accept hex values too. Add `fixed` (`primary: navy fixed`)
to keep the fill and its label the same in dark mode instead of
mirroring them.
`categories` sets the category colors (below) by hand; it may not list
a status scale.

Which color does which job is a brand decision, so the tool never
guesses it: a palette without `roles` gets neutral and status
tokens only.

## Output

For each project, `site/stylesheets/color/` holds:

- `tokens.css`: primitive custom properties such as `--color-navy-60`.
  They are static: one value each, the same in light and dark mode, for
  building semantic tokens rather than for use in components.
  `--color-white` and `--color-black` hold the palette's ends.
  `--color-<scale>-base` points to the step that holds the color the
  scale is built around.
- `semantic.css`: semantic tokens such as `--text` and `--primary`,
  built from the primitives with `light-dark()`. Components use these.

Preview pages go to `.preview/color/`, outside `site/`; they link to
the CSS in `site/stylesheets/color/`:

- `swatches.html`: every scale with hex values, contrast against the
  page, reports on near-duplicate scales and status color choices, and
  sample UI drawn with the semantic tokens in both modes.
- `dashboard.html`: a sample project-management app, copied from
  `templates/dashboard.html`, that uses only `semantic.css`. Its
  `--gap-*` block holds stand-ins for jobs the tokens do not cover yet.

`atoms/color/dist/index.html` (repo only) links to every example's swatches.

## What you get

Each palette produces scales of 21 steps (0, 5, 10 … 100):

- one scale per brand color;
- five status scales: red (error), amber (warning), green (success),
  blue (info) and purple (accent);
- one neutral scale, tinted with the first brand color's hue.

Step 0 is white and step 100 black: low numbers are light, high numbers
dark. Dark mode needs no second set. Against black, step 100 - n has the
same contrast as step n has against white, so a semantic token that uses
step 90 for text in light mode uses step 10 in dark mode. The swatch page
shows both views, labeled with the primitive each swatch is.

## The promise

Any two steps far enough apart have at least 4.5:1 contrast (WCAG AA).
With pure white and black that distance is 50: step 60 text on a step 10
background passes, so does step 90 on step 40. This holds for every
scale in both modes, so the step numbers replace manual contrast checks.

A softer white or black leaves less contrast to share out, so the
distance grows. The tool works it out from the palette and reports it:

| white | black | contrast | steps apart for 4.5:1 |
|---|---|---|---|
| `#ffffff` | `#000000` | 21.0:1 | 50 |
| `#fafafa` | `#000000` | 20.1:1 | 55 |
| `#fafaf7` | `#121212` | 17.9:1 | 55 |
| `#cccccc` | `#444444` | 6.1:1 | 85 |

A pair with less than 4.5:1 between them is rejected.

## Semantic tokens

A semantic token names a job, not a color. Most jobs are about
legibility, so they are a fixed distance from the page and hold for any
palette. With pure white and black (4.5:1 at 50 steps apart):

| token | step | promise |
|---|---|---|
| `--background` | 0 | the page |
| `--surface-1`, `--surface-2` | 5, 10 | cards, wells |
| `--border` | 20 | decorative lines |
| `--border-strong` | 50 | 3:1 on every surface (inputs, controls) |
| `--text` | 90 | 4.5:1 on every surface |
| `--text-muted` | 60 | 4.5:1 on every surface |
| `--text-disabled` | 35 | deliberately below AA |
| `--link`, `--link-hover` | 60, 65 | primary scale; 4.5:1 on every surface |
| `--focus` | 60 | primary scale; focus rings, 4.5:1 on every surface |

These come from the neutral scale, except links and focus, which use
the `primary` role's scale (body text color without one). Use
`--focus` for `:focus-visible` outlines, not the primary fill: a fill
can be too light for the 3:1 WCAG asks of a focus ring. Underline links
in running text: they are not 3:1 from body text.

Dark mode uses step 100 - n, lifted one step off black: the page is
neutral-95, a near-black gray, rather than the palette's black. That
leaves black below the page, so shadows built from `--color-black`
still show. Surfaces, borders, text, links and focus move up with the
page, so every promise holds; role fills and categories are mirrored
exactly.
`--border-strong` and `--text-muted` sit at step 10 plus the distance
for 3:1 and 4.5:1, so they move out with a softer white or black.

Each role, the status roles `error`, `warning`, `success` and `info`
plus any `roles` in the palette, gets five tokens from its scale:

- `--<role>`: a fill for buttons and badges: the scale's base color
  when white or black text reaches 4.5:1 on it, else the nearest step
  where one does (the build says when it moves);
- `--on-<role>`: that white or black, for labels on the fill;
- `--<role>-text`, `--<role>-surface`, `--<role>-border`: at the same
  steps as text-muted, surface-1 and border.

### Categories

`--category-1` … `--category-N` (with `--on-category-N` labels) color
charts, tags and avatars. They are the palette's own brand colors in
file order, or the scales a `categories:` line lists, so a monochrome
brand gets a monochrome dashboard and a loud one a loud dashboard. Each
fills like a role: the brand color itself when a white or black label
passes on it, mirrored in dark mode. Status scales are never categories.

Mirroring keeps contrast but not appearance: a dark navy button turns
pale blue in dark mode, and an amber one turns brown. Use `fixed` when
a role must look the same in both modes.

## The rules

The tool follows seven rules. Each one exists to fix a problem seen in a
real palette. Keep this list short: a new rule should replace or simplify
an existing one.

1. **Contrast sets lightness.** Contrast with the background grows by
   the same factor every step, from 1:1 at step 0 to the full contrast
   between white and black at step 100. So any two steps the same
   distance apart have the same contrast, and the distance that reaches
   4.5:1 follows from the palette's white and black. For each step the
   tool searches for the OKHSL lightness whose actual sRGB luminance hits
   that contrast. A formula is not enough: OKHSL
   lightness drifts from luminance for saturated colors, which broke the
   promise in the original method.
2. **One scale per brand color, with the color placed exactly.** Each
   brand color moves to the nearest step that keeps every 4.5:1 pair
   intact. The steps on its other side are respaced to make room, so no
   neighbor comes out nearly identical to it.
3. **Saturation tapers.** Each scale is most saturated at its base color
   and fades toward white and black, so tints stay soft and shades deep.
4. **Yellows lean orange as they darken.** At a fixed hue, dark yellows
   turn olive. Hues near yellow drift up to 40° toward orange below the
   base color; other hues keep their hue.
5. **Status colors move away from brand colors.** Each status color has
   a hue range that still reads correctly (red 15–35°, green 135–160°,
   amber 55–80°, blue 245–270°, purple 290–320°) and a preferred hue. It
   keeps the preferred hue if that is at least 30° from every saturated
   brand color (OKHSL saturation 0.25 or more). Otherwise it moves the
   least it needs to get 30° clear, or as far as its range allows. The
   build warns when one ends up within 15°.
6. **Status saturation follows the brand, with a minimum.** Muted brands
   get calmer status colors, but red, amber and green keep a minimum
   saturation (0.75, 0.85 and 0.60) so they stay recognizable.
7. **The neutral uses the first brand color's hue** at 10% saturation.

The build also reports scales that come out nearly identical (largest
Oklab difference between same-numbered steps under 0.035), so redundant
primitives can be merged.

## Limits

- A color that sits near the middle of the scale may have no step it can
  move to without one pair falling short of 4.5:1. With pure white and
  black that means about 4.0–4.5:1 or 4.6–5.3:1 against white. The build
  warns when that happens.
- Contrast follows WCAG 2, which tends to overstate contrast between dark
  colors. APCA is not used.
- Colors are sRGB only.
- The page background is the palette's white or black. Other surfaces,
  such as cards on a tinted page, are not checked.

## Background

The approach builds on Matt Ström-Awn's [Generating color
palettes](https://mattstromawn.com/writing/generating-color/):
OKHSL, scales computed from functions of the step number, and exponential
contrast. The lightness search, placing brand colors exactly, and the
status color rules are where this tool departs from it.

## Code

- `src/scale.ts`: contrast math, the lightness search, scale curves and
  placing brand colors on steps.
- `src/status.ts`: status color hue and saturation choices.
- `src/brand.ts`: reads palette files and lists every scale.
- `src/build.ts`: `buildColor`, which builds one project.
- `src/names.ts`: the name list and automatic naming.
- `src/semantic.ts`: semantic roles, their steps and promised pairs.
- `src/compare.ts`: near-duplicate detection.
- `src/interpolate.ts`: monotone curves for scales built from several
  colors.
- `scripts/build.ts`: builds every example.
- `tests/scale.test.ts`: the checks, run against every example palette.
