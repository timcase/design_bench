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
patterns, in light or dark mode. Serve the `design` folder, since the
page loads the other tools' `dist`:

    cd .. && python3 -m http.server 8765
    # http://127.0.0.1:8765/imagery/?project=automotive_blog

The sample photos come from Unsplash (credits in
`samples/CREDITS.md`); the critters are simple SVGs drawn for the
bench in Playground's palette tokens. They are samples, not part of
any project's output. `npm run samples` makes
the sizes and blurred previews the bench uses (needs ImageMagick).

## Project files

To start one, copy `template.yaml`: it shows every setting in use,
with comments on what each does and which are required.

    cp template.yaml projects/<name>.yaml

One `projects/<name>.yaml` file per project. Every setting is optional:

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
    references:                    # 3 to 5
      - samples/ref-1.jpg
    avoid:                         # as many as needed
      - handshakes

Placements: empty, error, onboarding, success, hero, opener, explainer,
sign-in. Traits and their words are in `imagery_decisions.md`,
decision 4; `framing` takes a list. `treatment` sits under photography
and `pattern` under abstract, the only mediums they apply to. A medium
is used only when it fills a placement: a section with none is checked
but changes nothing. Errors name the setting (`photography.treatment`).

`npm run build` writes, for each project (or `npm run build -- corpo`
for one), into `dist/<name>/`:

- `tokens.css`: custom properties on `:root`.
- `imagery.css`: the classes below, built only from those tokens.
- `pattern.svg`: the abstract pattern's tile, when the project uses
  a grid, dots or contour pattern.
- `grain.svg`: the grain texture, with `grain: yes`.

It reads the other tools' project files for settings (`lines:` from
`../borders`, `depth:` from `../elevation`) and the palette's `dist`
for colour names and contrast checks. `npm test` runs the tests. Run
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
