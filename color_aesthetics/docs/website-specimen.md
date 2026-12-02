# Website specimen (stage 3)

A realistic marketing page for judging generated palettes in context.
It is a visualization tool: it does not change, judge or correct
palettes. Generator output is byte-for-byte unchanged by this stage (the
v3 evaluation snapshot and `palette_audit_v3.csv` regenerate
identically).

## Using it

From an aesthetic's variations ("Swatches"), choose **Website preview**
for the selected variation or **Compare all four as websites**. The
preview page has three controls:

- **View:** compare all four, or a single palette
- **Variation:** 1–4; picking one in compare mode opens it full size
- **Device:** desktop (full width) or mobile (a 390 px frame); single
  view only

**Swatch view** returns to the variations with the same state. The URL
holds the aesthetic, generator version, seed, settings, selected
variation, view and device, for example
`#/aesthetic/heritage/preview?gen=3&seed=eval-1&mode=single&device=mobile`.

## The page

"Plotline", a fictional planning tool for small teams. The page has:

- a header (logo, navigation, sign-in, primary action)
- a hero (badge, headline, copy, two buttons, a weekly-progress panel)
- three feature cards
- a surface band (checklist and two stat blocks)
- a testimonial with avatar and customer wordmarks
- a primary-colored call-to-action band
- a footer

Content, typography, spacing, radii, dimensions and layout are fixed in
`src/ui/specimen.ts` and the `.sp-*` rules in `src/styles.css`. Only
colors vary. The layout responds to its container (container queries,
breakpoint 760 px), so the mobile frame shows the real mobile layout.

## Role mapping

| Role | Used for |
|---|---|
| Canvas | Page, header, hero, feature and testimonial sections; inverse button in the CTA band |
| Surface | Feature cards, hero panel, content band, footer; hover of the inverse button |
| Foreground | Headings and body text on canvas and surface |
| Primary | Primary buttons, logo mark, first progress bar, CTA band, link underlines |
| Secondary | Secondary button, feature icon tiles, avatars, second progress bar |
| Accent | Badges, checklist marks, quotation mark, third progress bar |

## Derived values

Defined in `src/ui/specimenTokens.ts`. The page shows them under "How
colors are applied".

| Value | Rule |
|---|---|
| Text on primary, secondary, accent | Palette foreground, canvas or surface, whichever contrasts most. Black or white only if none reaches 4.5:1 (flagged as a fallback). |
| Supporting text | Foreground mixed 30% toward the canvas in OKLab, backed off to 20%, 10% or 0% until it reaches 4.5:1 on canvas and surface. |
| Borders | Canvas mixed 15% toward foreground. |
| Hover fills | The fill mixed 12% toward black or white, away from its text color, so hover never lowers label contrast. |
| Link text | Primary if it reaches 4.5:1 on canvas and surface; otherwise foreground with a primary underline. |

Decorative marks (icons, quotation mark, progress bars, logo mark) use
role colors directly and are not text.

## What the specimen exposes (evaluation dataset, 224 palettes)

These are observations about the generator, recorded and left
unfixed:

- **Primary is not readable as link text in 185 palettes (83%), across
  all 28 aesthetics.** Links fall back to foreground text with a
  primary underline.
- **Text on primary, secondary and accent fills needs black or white in
  81, 81 and 84 palettes (about 36–38%).** These are mid-tone fills on
  which neither the palette's text color nor its canvas reaches 4.5:1.
  The generator guarantees text contrast only on canvas and surface.
- **Supporting text equals the foreground in 20 palettes**, where even
  a 10% mix toward the canvas would drop below 4.5:1 (usually
  low-contrast aesthetics).

Visual fidelity in context is still unverified. The specimen exists so
a reviewer can judge it.

## Tests

- `tests/specimen.test.ts` covers:
  - roles applied unchanged to their documented elements
  - identical structure and content across palettes
  - deterministic rendering
  - 4.5:1 for every text element, button, link and hover state across
    all 224 palettes
  - derived values documented, with fallbacks flagged
- `tests/preview.test.ts` covers:
  - switching all four candidates
  - preserving aesthetic, seed, settings, version and pick in the URL
  - compare and single modes, and the mobile frame
  - links between the swatch and website views
  - axe checks on both modes
- `tests/layout.browser.test.ts` runs in headless Chrome at 1280 px
  and 390 px windows:
  - no horizontal overflow in the single, mobile and compare views
  - the mobile layout applies inside the frame
  - compare tiles scale uniformly without distortion

  It skips with a message if Chrome is not found; set `CHROME_PATH` to
  point at a browser.

## Limitations

- One page design. A palette may read differently in other layouts.
- Compare tiles are scaled-down 1280 px pages; fine text is small at
  narrow widths. Open a tile full size for detail.
- The specimen is hidden from assistive technology (it is a picture of
  a website). Each preview has a text alternative listing its colors.
