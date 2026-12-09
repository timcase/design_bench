# Layout: design

Agreed with the user on 2026-12-08. This is the design for the layout
tool in `layout/`. It is written for whoever plans and builds it.
Read a sibling's `HANDOFF.md` (e.g. `../sizing/HANDOFF.md`) first for
the system's conventions.

## Intent

The user lays out every page with Every Layout primitives (Stack,
Cluster, Center and the rest). They are not an optional extra: no
layout gets designed without them, so they belong in the system as a
tool of their own, built on the tokens the other tools already make.

Spacing was made for them ("Spacing is meant for Every Layout
primitives", `../spacing/README.md`), typography supplies
`--measure`, sizing supplies `--page-width`, and imagery supplies the
ratios. Layout turns those values into classes.

### Goals

- One class per primitive and spacing step, named so the markup reads
  as the layout: `stack-2`, `cluster-between-0`, `center-measure-1`.
- No custom properties in markup.
- Few project settings; every one optional.
- Tokens read from the other tools at run time, never copied.

### Non-goals

- Spacing for written content from Markdown or a CMS (see Deferred).
- Container queries (see Deferred).
- Icon alignment: `../icons` already does it.

### Anti-goals (failure even if it works)

- A primitive makes a visual choice (colour, border, corners). The
  one exception is Reel's scrollbar.
- A class whose meaning depends on how many siblings an element has.
- Markup that needs a `style` attribute to get a layout right.

## Class naming

Every class is `<primitive>-<choice>-<step>`, or
`<primitive>-<step>` when there is no choice:

- **Step** is one of spacing's eight layout steps: `000`, `00`, `0`,
  `1`, `2`, `3`, `4`, `5`. It always means the primitive's space (gap,
  gutter, padding or margin), as `var(--space-<step>)`.
- **No bare classes.** `stack` alone does not exist; every use names
  its step, so every gap is chosen and visible in the markup.
- **Detail steps are left out.** `--space-detail-*` is for the
  insides of components, which components handle in their own CSS.
- **Choice** comes before the step: `center-measure-1`,
  `sidebar-end-2`, `cluster-between-0`.

Because classes read `--space-*`, `data-density` and the fluid scale
apply to every primitive with no extra work.

## One-off overrides

Some primitives read a size from a custom property with a default.
Markup never sets it. A one-off is a class in the project's own CSS:

    .pricing-plans { --switcher-threshold: 30rem; }

    <div class="switcher-1 pricing-plans">…</div>

Set the primitive's own property, never the token it defaults to:
setting `--measure` would also change every `center-measure-*` and
everything else inside that reads it.

| Property | Primitive | Default |
|---|---|---|
| `--sidebar-width` | Sidebar | the sidebar's content width |
| `--switcher-threshold` | Switcher | `var(--measure)` |
| `--grid-min` | Grid | `16rem` |
| `--cover-min-height` | Cover | `100svh` |
| `--reel-item-width` | Reel | each item's content width |

## Primitives

### Stack

    stack-<step>
    stack-split               on one child

- Children in a column, `--space-<step>` between them. Direct
  children only.
- **Split:** `stack-split` on a child pushes everything after it to
  the bottom (`margin-block-end: auto`). For cards in a grid whose
  footers should line up. It only shows when the Stack is taller than
  its content; otherwise it does nothing, harmlessly.
- **No recursive variant.** Written content needs different gaps for
  headings, paragraphs and lists; one gap at every depth can't give
  that.

### Cluster

    cluster-<step>            start
    cluster-end-<step>        e.g. dialog buttons
    cluster-between-<step>    e.g. header: logo left, nav right
    cluster-center-<step>

- Wrapping row with `gap`.
- Items are centred vertically (`align-items: center`). Start or
  baseline alignment is a one-off class in the project's CSS, e.g.
  the system page's rows of fields:
  `.fields { align-items: start }`.

### Center

    center-measure-<step>     max width var(--measure)
    center-page-<step>        max width var(--page-width)

- Caps the width, centres the block, and adds `--space-<step>` as
  gutters on the left and right (`box-sizing: content-box`, so the
  gutters sit outside the width).
- Where `--page-width` is `none` (sizing `page: full`, e.g. Corpo),
  `center-page-*` adds only gutters. That is correct.

### Frame

    frame-square  frame-portrait  frame-standard
    frame-photo   frame-wide      frame-cinema

- `aspect-ratio: var(--ratio-<name>)` from imagery, crops overflow,
  and makes an `img`, `video`, `iframe`, `canvas` or `svg` child fill
  the box (`object-fit: cover` where it applies).
- No step: Frame has no space.
- **Shape only.** For images, pair it with imagery's look:
  `class="frame-wide image-frame"`. Video, maps, charts and
  placeholders use Frame without imagery's corners and placeholder.

### Sidebar

    sidebar-start-<step>      first child is the sidebar
    sidebar-end-<step>        last child is the sidebar

- Two children side by side with `gap`; they stack when the main
  child would be narrower than 50% of the container (fixed).
- **Sidebar width:** `flex-basis: var(--sidebar-width, auto)`, so by
  default the sidebar is as wide as its content. A project can set a
  width in its project file (commented out in the template); a single
  sidebar can override it with a class.
- `start` and `end` rather than left and right, so they flip in
  right-to-left text.

### Switcher

    switcher-<step>

- Children side by side in equal widths, all stacking at once when
  the container is narrower than `--switcher-threshold` (default
  `var(--measure)`, project setting optional).
- **Limit 4, fixed:** five or more children always stack. More in a
  row is a Grid or a Cluster.

### Grid

    grid-<step>

- `grid-template-columns:
  repeat(auto-fill, minmax(min(var(--grid-min), 100%), 1fr))`.
- **`auto-fill`:** items keep their size when there are too few to
  fill a row; the leftover space stays empty, so a grid of three
  lines up with a grid of eight.
- **Capped at 100%:** one column never overflows a narrow screen.
- **Minimum 16rem** by default (256px at 16px text): one column on a
  360px phone, two at 768px, four at 1240px. It matches the 14 to
  18rem the system page uses by eye, and Every Layout's 250px. In
  `rem`, so a larger browser text size gives fewer, wider columns.
  Project setting optional.
- Equal columns only. Uneven columns, spans and named areas are
  plain CSS Grid, outside this tool.

### Cover

    cover-<step>
    cover-main                on the centred child

- At least `--cover-min-height` tall (default `100svh`, which doesn't
  jump when a phone's address bar shows or hides). `--space-<step>`
  is the padding and the least space between the main child and a
  header or footer.
- `cover-main` marks the child centred vertically. Explicit, so it
  works for a form or image as well as a heading, and stays right
  when a header or footer is added.

### Box

    box-<step>

- Padding on all sides, nothing else. Borders and colours come from
  the component on it (`box-1 card`), using the colour and borders
  tools.

### Reel

    reel-<step>

- Horizontal scrolling row. `--space-<step>` between items and
  between the items and the scrollbar.
- Items are their content width unless `--reel-item-width` is set.
- **Scrollbar visible, thin, in the project's colours**
  (`scrollbar-width: thin`, `scrollbar-color` from colour roles). A
  hidden scrollbar leaves mouse users no clue there is more. The one
  visual choice a primitive makes.

### Imposter

    imposter-<step>

- Absolutely positioned, centred over its nearest positioned
  ancestor, kept `--space-<step>` from its edges.
- **Always contained:** if bigger than what it covers, it shrinks and
  scrolls instead of spilling out.
- **No fixed variant.** Overlays centred on the screen are the job of
  `<dialog>` and popover, which also handle focus, Escape and the
  backdrop.

### Not in layout

- **Icon:** `../icons` already has Every Layout's Icon (`.icon` at
  `1cap`, `.with-icon` on the baseline with an `0.5em` gap), plus
  `.standalone` and `.directional`. The gap follows the font size,
  not the spacing scale.
- **Container:** see Deferred.

## Layout sizes moved from sizing

`../sizing/sizing_decisions.md` once listed the sizes inside the
primitives, as fixed defaults no project could change. Those values
came from the spacing bench, without reasons. Layout now owns them,
with the defaults above (each Every Layout's own, or reasoned, as for
the grid) and the optional project settings below; sizing points
here.

| Value | Was (sizing) | Now |
|---|---|---|
| Sidebar width | 16rem | content width |
| Sidebar switch point | 55% | 50%, fixed |
| Switcher threshold | 40rem | `var(--measure)` |
| Grid minimum column | 15rem | 16rem |

## Project file

`projects/<name>.yaml`, every key optional. `template.yaml` shows them
commented out, with what each does:

    # Optional. How wide the narrow side of every sidebar-* is.
    # Leave out and the sidebar is as wide as its content, which
    # suits most navs and filter panels. Set it when sidebars should
    # line up across pages, e.g. a dashboard nav. Any CSS length.
    # sidebar width: 16rem

    # Optional. Below this container width, every switcher-* stacks
    # its children. Leave out to use the line length (--measure).
    # switcher threshold: 40rem

    # Optional. The narrowest a grid-* column gets before the grid
    # drops a column. Leave out for 16rem.
    # grid min: 16rem

A setting that is present becomes a custom property in the project's
`tokens.css`; the generated `layout.css` carries a one-line comment
at each such property pointing back to the project file.

## Output

Following the siblings (`npm run build`, `dist/<name>/`, header
ending "Generated by scripts/build.ts. Do not edit."):

- `tokens.css`: only the settings the project file sets.
- `layout.css`: every class above. Generated, not hand-written, so
  the step and ratio lists come from spacing and imagery and can't
  drift. Load after spacing, sizing, typography and imagery tokens.

## Ownership

| Part | Owner |
|---|---|
| Everything in this document unless listed below | layout |
| Space steps, density | `../spacing` |
| `--measure` | `../typography` |
| `--page-width` | `../sizing` |
| Ratio names and values, `.image-frame` look | `../imagery` |
| Icon sizing and alignment | `../icons` |
| Scrollbar colours | `../color` |

## Open items

- **The spacing bench** (`../spacing/index.html`) writes its own
  primitives with sizing's old values (sidebar 16rem, 55%; switcher
  40rem; grid 15rem, `auto-fit`). Replace them with `layout.css`
  once it is built.
- **The system page.** `../system/index.html` has ad-hoc versions
  (`.sub` is a Stack, `.row` a Cluster, `.grid` a Grid with inline
  `--min`). Not yet decided whether it switches to layout's classes
  and gains a Layout section.
- **Imagery's README** says of `.image-frame` "Set aspect-ratio on
  it"; it should point to `frame-*` instead.

## Deferred

- **Written content** from Markdown or a CMS: spacing between
  headings, paragraphs and lists. Probably typography's, as its own
  decision.
- **Container** (`container-type: inline-size`). Nothing uses
  container queries yet outside two benches, and size containment
  stops an element taking its width from its content. Add it, with a
  name that doesn't clash with the common "max-width wrapper"
  meaning of `container`, when a component needs one.

## Left to the builder

- Exact CSS for each primitive, following Every Layout, within the
  rules above.
- Which colour roles the Reel scrollbar uses.
- Whether every project's `layout.css` is identical apart from the
  comments (it should be; settings live in `tokens.css`).
- A bench page, in the siblings' style.
