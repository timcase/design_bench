# Layout

Writes Every Layout primitives as CSS classes for a project, named
after spacing's steps: `stack-2`, `cluster-between-0`,
`center-measure-1`. What each choice means and why:
`layout_decisions.md`. The full design:
`docs/2026-12-08-layout-design.md`.

## A project

`template.yaml` is `config/layout.yaml`; `npx design-bench init`
writes it. Every setting is optional and shown commented out, with
what it does.

One `config/layout.yaml` file per project. Most projects set
nothing:

    sidebar width: 16rem        # default: the sidebar's content width
    switcher threshold: 40rem   # default: the line length (--measure)
    grid min: 12rem             # default: 16rem

Each is a CSS length, such as `16rem`; a number without a unit is an
error.

## Build and test

    npm install               # once
    npm run build             # every project
    npm run build -- corpo    # one project
    npm test

`npm run build` writes, in each example project,
`site/stylesheets/layout/layout.css`, the classes (the same for every
project), and `site/stylesheets/layout/tokens.css`, the sizes the
project file sets. Load both after the color, typography, spacing,
sizing and imagery tokens.

## Classes

`<step>` is one of spacing's layout steps: `000`, `00`, `0`, `1` to
`5`. It is always the primitive's space: gap, gutter, padding or
margin. There are no bare classes (`stack` alone doesn't exist) and
no detail steps.

| Primitive | Classes |
|---|---|
| Stack | `stack-<step>`; `stack-split` on a child pushes the rest down |
| Cluster | `cluster-`, `cluster-end-`, `-between-`, `-center-<step>` |
| Center | `center-measure-<step>`, `center-page-<step>` |
| Frame | `frame-<ratio>`: square, portrait, standard, photo, wide, cinema |
| Sidebar | `sidebar-start-<step>`, `sidebar-end-<step>` |
| Switcher | `switcher-<step>` |
| Grid | `grid-<step>` |
| Cover | `cover-<step>`; `cover-main` on the centred child |
| Box | `box-<step>` |
| Reel | `reel-<step>` |
| Imposter | `imposter-<step>` |

For an image, pair Frame with imagery's look: `frame-wide
image-frame`. Icons next to text are the icons tool's `.with-icon`.

## One-off sizes

Markup never sets a custom property. For one use that needs another
size, add a class in the project's own CSS that sets the primitive's
property:

    .pricing-plans { --switcher-threshold: 30rem; }

    <div class="switcher-1 pricing-plans">…</div>

| Property | Primitive | Default |
|---|---|---|
| `--sidebar-width` | Sidebar | the sidebar's content width |
| `--switcher-threshold` | Switcher | `var(--measure)` |
| `--grid-min` | Grid | `16rem` |
| `--cover-min-height` | Cover | `100svh` |
| `--reel-item-width` | Reel | each item's content width |

Set the primitive's own property, never `--measure`: that would also
change every `center-measure-*` and all text inside.

Other alignment in a Cluster (tops, baselines) is the same kind of
one-off: `.fields { align-items: start; }`.

## Rules

- Primitives arrange; they make no visual choices (colour, borders,
  corners). The one exception is Reel's thin scrollbar.
- Don't put a primitive on `<dialog>`: its `display` would show the
  dialog when closed. Put it on an element inside.
- Imposter centres over its nearest positioned ancestor: give that
  ancestor `position: relative`.
