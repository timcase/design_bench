# Imagery

Exploring imagery as a design-system decision. What each choice means
and why the rest is decided for you: `imagery_decisions.md`. The
agreed design and the build plan: `docs/`. Context from the
elevation work: `HANDOFF.md`.

## Test bench

`index.html` shows Corpo, Playground and the automotive blog with
their real colour, type, spacing, sizing, radius, border, elevation,
motion and icon tokens: each project's brief, its placements and their
fallbacks, the six ratios with a movable focal point, every treatment,
frames, text over images, loading and missing images, and abstract
patterns, in light or dark mode.

From the repo root, `npm run dev` builds every example and serves the
page, rebuilding when an example's config changes:

    npm run dev
    # http://localhost:5173/imagery/?project=automotive_blog

`npm run system -- <name>` shows one example's whole system instead.

Each example's sample photos live in `examples/<name>/imagery/`,
from Unsplash (credits in `CREDITS.md` there). The critters and logos
in `samples/` are simple SVGs drawn for the bench in Playground's
palette tokens. They are samples, not part of any project's output.
`npm run samples` makes the sizes and blurred previews beside each
example's originals (needs ImageMagick); `src/samples.ts` does the
work, as `makeSamples(projectRoot)`.

## Project files

`template.yaml` shows every setting in use, with comments on what
each does. It is `config/imagery.yaml`; `npx design-bench init`
writes it.

One `config/imagery.yaml` file per project. Every setting is optional:

    photography:                   # one section per medium used
      placements: [hero, opener]   # where it goes
      treatment: tinted            # natural, tinted, mono or duotone
                                   # leave out for natural
      light: natural               # the brief: <trait>: word
    illustration:
      placements: [empty, error]
      fill: flat
    abstract:
      placements: [sign-in]
      pattern: contour             # grid, dots, contour or gradient
                                   # leave out for grid
    grain: yes                     # leave out for no
    blur preview: yes              # leave out for no
    references:                    # 3 to 5, from the project folder
      - imagery/ref-1.jpg
    avoid:                         # as many as needed
      - handshakes

Placements: empty, error, onboarding, success, hero, opener, explainer,
sign-in. Traits and their words are in `imagery_decisions.md`,
decision 4; `framing` takes a list. `treatment` sits under photography
and `pattern` under abstract, the only mediums they apply to. A medium
is used only when it fills a placement: a section with none is checked
but changes nothing. Errors name the setting (`photography.treatment`).

`npm run build` writes, for each example project (or
`npm run build -- corpo` for one), into `site/stylesheets/imagery/`:

- `tokens.css`: custom properties on `:root`.
- `imagery.css`: the classes below, built only from those tokens.
- `pattern.svg`: the abstract pattern's tile, when the project uses
  a grid, dots or contour pattern.
- `grain.svg`: the grain texture, with `grain: yes`.

It reads the project's other configs for settings (`lines:` from
`config/borders.yaml`, `depth:` from `config/elevation.yaml`) and
`site/stylesheets/color/` for colour names and contrast checks, so build
color first. A `references:` path that is not a file in the project is an
error. `npm test` runs the tests. Run
`npm install` once for the `yaml` parser; Node runs the TypeScript
directly.

## Load order

After the palette (`tokens.css`, `semantic.css`), sizing, radius,
spacing, borders, elevation and motion tokens; then imagery's
`tokens.css` and `imagery.css`.

## Tokens

| Token | What |
|-------|------|
| `--ratio-square` … `--ratio-cinema` | The six ratios, as `n / d` |
| `--image-focus-x`, `--image-focus-y` | Focal point, set per image |
| `--image-edge-width`, `--image-edge-colour` | The edge line |
| `--image-radius`, `--logo-radius` | Corners, from radius |
| `--image-placeholder` | Fill while loading |
| `--image-fade` | Fade-in timing, from motion |
| `--image-dim` | Dark-mode layer over Brand photos |
| `--image-scrim`, `--image-scrim-gradient` | Behind text on photos |
| `--logo-plate` | The light plate behind logos |
| `--image-tint`, `--image-duotone-*` | Treatment colours |
| `--pattern-*` | Abstract pattern mask, ink, size |

## Rules components follow

The full list is in `imagery_decisions.md`. In short:

- Content and Supplied images are never treated or dimmed. Only
  wrappers with the `brand-photo` class get the treatment.
- Text over photos is light, on a scrim, gradient or panel; Content
  images never get the flat scrim.
- Every image keeps its space (ratio or width and height) before it
  loads.
- Alt text does the image's job; decorative images get `alt=""`.
