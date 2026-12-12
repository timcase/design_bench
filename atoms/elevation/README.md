# Elevation

Exploring elevation as a design-system decision. What each choice
means and why the rest is decided for you: `elevation_decisions.md`.
Context from the borders work: `HANDOFF.md`.

## Test bench

`index.html` shows Corpo and Playground with their real colour, type,
spacing, sizing, radius and border tokens, and lets you change only
the elevation: all four depths side by side, or one on the full page,
in light or dark mode, with a menu, toast and dialog open.

From the repo root, `npm run dev` builds every example and serves the
page, rebuilding when an example's config changes:

    npm run dev
    # http://localhost:5173/elevation/?project=playground

`npm run system -- <name>` shows one example's whole system instead.

## Project files

`template.yaml` shows every setting in use, with comments on what
each does. It is `config/elevation.yaml`; `npx design-bench init`
writes it.

One `config/elevation.yaml` file per project, with two optional lines:

    depth: hard            # outlined, filled, soft or hard
                           # leave out for outlined
    hard-shadows: down     # down or diagonal; only with depth: hard
                           # leave out for down

`npm run build` writes `site/stylesheets/elevation/tokens.css` in each example
project (or `npm run build -- corpo` for one). It reads
`config/borders.yaml` for the outline width, which hard
offsets follow, and warns when `depth: hard` meets thin lines.
`npm test` runs the tests. Run `npm install` once for the `yaml`
parser; Node runs the TypeScript directly.

## Tokens

Each level has a surface, a shadow, and where it applies a border
colour and a shift (a `translate` value):

| Level | Used for |
|-------|----------|
| resting | Cards, panels, tiles |
| raised | Hovered clickable card, scrolled sticky header |
| pressed | A clickable card while held |
| floating | Menus, popovers, tooltips, toasts, dragged items |
| overlay | Dialogs, sheets, drawers |

Every level has a surface and a shadow. Resting, floating and overlay
also have a border colour; raised and pressed have a shift.

Named `--<level>-<token>`, such as `--floating-shadow`. Also
`--scrim` (dialog backdrops), `--layer-sticky` (z-index inside the
page), and the colours shadows are built from: `--shadow-key`,
`--shadow-ambient` (mixed from the palette's `--color-black`) and
`--shadow-ink` (hard shadows and their outlines).

Fixed px on `:root`: they don't grow with the screen or follow
density. Load after the palette's `semantic.css` and the borders
tokens.

## Rules components follow

- Resting:
  `background: var(--resting-surface);
  border: var(--border-width) solid var(--resting-border);
  box-shadow: var(--resting-shadow)`.
- Only things you can click or drag go to raised on hover and pressed
  while held. Raised keeps the resting border.
- Floating and overlay always draw their border:
  `border: var(--border-width) solid var(--floating-border)`.
- Selected things list the inset border first, then the level:
  `box-shadow: inset 0 0 0 1px var(--primary), var(--selected-shadow);
  translate: var(--selected-shift)`. Shadow tokens are never `none`,
  so the list stays valid. In hard depth a selected card stays at
  the raised height; elsewhere it keeps its resting shadow.
- Floating things go in the top layer (`popover`, `<dialog>` with
  `showModal()`), not a z-index. `::backdrop` uses `--scrim`.
- Shifts, shadows and surfaces transition together with
  `--duration-fast` and `--ease-enter` from `../motion`, so a hard
  press keeps the card and its shrinking ledge in step.
- Reduced motion is motion's rule (`../motion/motion_decisions.md`,
  "Reduced motion keeps fades and removes travel"). Motion's tokens
  shorten the fades themselves; components set `translate: none` on
  the shifts under `prefers-reduced-motion`, since the shift tokens
  are elevation's. The shadow and surface still change.
