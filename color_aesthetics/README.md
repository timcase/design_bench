# Color Aesthetic Explorer

A prototype for browsing 28 color aesthetics, inspecting the nine
characteristics that define each one, and generating palette variations
from those characteristics.

It is an experiment: can a recognizable aesthetic be represented as a
structured profile and used to generate several coherent palettes? The
technical document describes how, and the evaluation report shows where
the model works and where it does not.

## Run it

Requires Node 20 or newer.

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # unit, generator and accessibility tests
npm run typecheck
npm run build      # static site in dist/
npm run evaluate   # regenerates docs/evaluation.md
npm run gallery    # writes docs/review/gallery.html for human review
npm run feasibility  # regenerates docs/refinement/gamut-feasibility.md
npm run snapshot -- <label>  # saves all evaluation palettes as JSON
npm run audit      # post-fix audit vs docs/review/palette_audit.csv
```

No backend, accounts or persistence. All state is client-side. The
generator version, settings and seed are kept in the URL (`gen=3`), so a
link reproduces the same variations. Links from earlier versions carry
an older or no `gen` value; the app says their palettes differ from the
originals.

## Using it

- **Catalog.** Search by name, mood or characteristic (for example
  "extreme contrast" or "neon"). Filter by family, temperature, chroma,
  lightness, contrast and hue family. Choices within a group widen the
  results; choices across groups narrow them. Click any swatch to copy
  its hex value.
- **Detail.** The full description, the representative palette, a short
  note on what makes the aesthetic recognizable, and all nine
  characteristics. The last column measures the representative palette
  with the generator's own rules.
- **Variations.** Choose Generate variations to get four candidates.
  Each shows an abstract composition (canvas, surface, text, primary,
  secondary and accent) and its three to six colors. Leave a control on
  Profile to let candidates range across what the profile accepts, or
  pin a value. The six controls are temperature, chroma, lightness,
  contrast, dominant hue family and hue diversity. Changing a control regenerates with the same seed, so
  differences come from your change. Select a candidate to see which
  roles each color plays, its OkHSL and OKLCH values, how it was built,
  and how it measures against the profile.
- **Website preview.** From the variations, open the selected palette or
  all four in a realistic marketing page. The page is identical for
  every palette; only the colors change. Switch variations, compare all
  four side by side, or check desktop and mobile sizes. See
  `docs/website-specimen.md`.

## Project layout

```
color-aesthetics.html                 original catalog (reference only)
color-aesthetics-characteristics.md   original nine-characteristic mapping
src/data/catalog.ts       Aesthetic: identity, description, palette
src/data/profiles.ts      AestheticProfile source cells, verbatim
src/data/normalizedProfiles.ts  generation profiles v2: corrections,
                          treatments, composition weights
src/model/                types, scales and numeric mappings, hue vocabulary,
                          profile parser, catalog insights
src/catalog/search.ts     search and filtering (pure)
src/color/                OKLCH/OkHSL helpers, neutrality, gamut-aware
                          placement, composition analyzer
src/generator/            seeded RNG, palette generator, conformance check
src/ui/                   views (no framework)
tests/                    Vitest suites
scripts/                  evaluation, gallery, feasibility, snapshot
docs/generation.md        algorithm, definitions, evidence, limitations
docs/palette-composition.md  roles, weights, neutrality
docs/taxonomy-audit.md    source inconsistencies and corrections
docs/visual-evaluation.md human review process
docs/website-specimen.md  website preview: mapping, derived values, findings
docs/evaluation.md        generated evidence report
docs/refinement/          phase-1 analysis, plan, feasibility study
docs/baseline/            frozen version-1 results
docs/review/              review gallery and ratings
```

Dependencies: `culori` for color conversion and gamut mapping, and
self-hosted Schibsted Grotesk for the interface font. Vite, Vitest,
TypeScript, jsdom, axe-core and puppeteer-core (drives the installed
Chrome for layout tests) are dev-only.

## Accessibility

The interface uses native buttons, links, checkboxes and radio inputs, so
it is fully keyboard operable. Focus is always visible. Selection is
shown with text and shape as well as color. axe-core runs in the test
suite against the catalog and the detail view (its color-contrast rule
needs a layout engine and is disabled there; the interface's gray text
colors measure 5.3:1 or better against their backgrounds).

These checks cover the tool's own interface. Generated palettes are
**not** checked for WCAG compliance; semantic contrast validation belongs
to a later stage.

## Palette quality status

Automated checks show the generator meets its own definitions and
removed the defects found so far: mid-gray canvases, olive or brown
where shades were not intended (version 2), and the text-contrast
failures, saturated fields and unwanted dark canvases found by the
independent review (version 3, `docs/review/review-response.md`). They do **not** show that the
palettes look like their aesthetics. Visual fidelity is unverified until
human review is recorded (`docs/visual-evaluation.md`).
