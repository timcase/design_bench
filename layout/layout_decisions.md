# Layout Decisions for a Design System

What the layout classes do, and why they work the way they do. Most
projects need no project file settings at all; the last section says
when to set one. The full reasoning is in
`docs/2026-12-08-layout-design.md`.

## How classes are named

**The number is always a spacing step.** `stack-2` puts
`--space-2` between children; `box-1` pads with `--space-1`. The
steps are spacing's eight layout steps, `000` to `5`, so classes
follow the fluid scale and `data-density` with no extra work.

**There is no bare class.** `stack` alone doesn't exist. Every use
names its gap, so every gap in the markup is a choice you can see,
and comparing gaps (smaller inside a group than between groups) is a
matter of comparing numbers.

**Detail steps are left out.** The 2, 4 and 8px steps are for the
insides of components, which components handle in their own CSS.

**A choice comes before the number:** `center-measure-1`,
`sidebar-end-2`, `cluster-between-0`.

**No custom properties in markup.** One-off sizes are a class in the
project's own CSS (see the README).

## The primitives

### Stack: children in a column

The workhorse. Only direct children are spaced: nested content has
its own stacks.

**Pushing the rest to the bottom:** `stack-split` on a child, e.g. so
card footers line up across a row. A marker on the child rather than
a count on the parent, so adding a child above doesn't move it.

**Not decided here:** spacing for written content from Markdown or a
CMS. Headings, paragraphs and lists need different gaps, which one
gap at every depth can't give.

### Cluster: a row that wraps

Tags, buttons, nav links. Four ways to spread the items, because the
first three come up constantly: `cluster-` (start: tags),
`cluster-end-` (dialog buttons), `cluster-between-` (logo left, nav
right), and `cluster-center-`. Items are centred vertically; tops or
baselines are a one-off class.

### Center: a capped, centred column

`center-measure-` caps at the line length (`--measure`), for reading;
`center-page-` at the page width (sizing's `--page-width`). The
number is the gutter on each side, so content never touches the
screen edge. Where the page is full width (Corpo), `center-page-`
only adds gutters.

### Frame: crop to a ratio

Uses imagery's six ratio names: `frame-wide`, not `frame-16x9`. Frame
is shape only, so it works for video, maps, charts and placeholders;
for an image, add imagery's `image-frame` for corners and the loading
placeholder.

### Sidebar: narrow beside wide

`sidebar-start-` when the sidebar is the first child, `sidebar-end-`
when it is the last (start and end, so it flips in right-to-left
text). The sidebar is as wide as its content unless a width is set,
which suits a narrow icon nav and a wide filter panel alike. They
stack when the main part would be under half the width.

### Switcher: side by side, or all stacked

Equal-width children that all stack at once below a threshold, never
two on one row and one on the next. The threshold is the line
length: panels stack once each would be too narrow to read. Five or
more children always stack; more in a row is a Grid or a Cluster.

### Grid: equal columns that fit

As many columns as fit, each at least 16rem: one on a 360px phone,
two at 768px, four at 1240px, with no breakpoints. When there are too
few items to fill a row, they keep their size and the rest of the row
stays empty, so a grid of three lines up with a grid of eight. Uneven
columns, spans and named areas are plain CSS Grid.

### Cover: a screen-tall section

Landing heroes and sign-in screens. The child marked `cover-main` is
centred vertically; a header or footer sits at the edges. At least a
screen tall, using `100svh` so it doesn't jump as a phone's address
bar shows and hides.

### Box: padding

Padding and nothing else. Borders and colour come from the component
on it (`box-1 card`).

### Reel: a row that scrolls sideways

Thumbnails, related articles, filter chips. The scrollbar stays
visible, thin and in the project's colours: hidden, it leaves mouse
users no clue there is more. The one visual choice a primitive makes.

### Imposter: on top, centred

A play button over a video, a message over a chart. Centred over its
container, never spilling out of it. Not for whole-screen overlays:
`<dialog>` and popover do those, with focus and Escape handled.

### Not here

**Icon:** the icons tool already sizes icons to the text and lines
them up (`.with-icon`). **Container** (for container queries): left
out until a component needs one.

## Project settings

All optional. Set one only when the whole project wants the same
size, and its default is wrong for it.

- **`sidebar width`** (default: the content width). Set it when every
  sidebar should line up across pages, e.g. a dashboard nav.
- **`switcher threshold`** (default: the line length). Set it when
  the project's panels hold much less, or more, than a paragraph.
- **`grid min`** (default: 16rem). Set it when the project's grids
  hold smaller or larger things, e.g. dense stat tiles.

For one use, don't change the project: add a class that sets the
primitive's property (see the README).
