# Borders

Exploring border width as a design-system decision. What each choice
means and why the rest is decided for you: `borders_decisions.md`.
Context from the radius work: `HANDOFF.md`.

## Test bench

`index.html` shows Corpo and Playground with their real colour, type,
spacing, sizing and radius tokens, and lets you change only the lines.
From the repo root, `npm run dev` builds every example and serves the
page, rebuilding when an example's config changes:

    npm run dev
    # http://localhost:5173/borders/?project=playground&lines=project

`npm run system -- <name>` shows one example's whole system instead.

## Project files

`template.yaml` shows every setting in use, with comments on what
each does and which are required. It is `config/borders.yaml`;
`npx design-bench init` writes it.

One `config/borders.yaml` file per project, with one optional line:

    lines: bold           # thin, bold or heavy; leave out for thin

`npm run build` writes `site/stylesheets/borders/tokens.css` in each example
project (or `npm run build -- corpo` for one). `npm test` runs the tests. Run
`npm install` once for the `yaml` parser; Node runs the TypeScript
directly.

| Token | thin | bold | heavy |
|-------|------|------|-------|
| `--border-width` (cards, buttons, fields) | 1px | 2px | 3px |
| `--border-width-emphasis` (selected, checkboxes) | 2px | 3px | 4px |
| `--border-width-divider` (rows, list items) | 1px | 1px | 1px |
| `--focus-width` / `--focus-offset` | 2px | 2px | 2px |

Fixed px on `:root`: they don't grow with the screen or follow
density. Colours come from `../color`.

## Used by other tools

`../icons`, `../elevation` and `../imagery` read `config/borders.yaml`
with this tool's own `parseProject` (`src/project.ts`) and `widths`
(`src/borders.ts`), so they can't disagree with it. Keep those two
exports stable, or update those tools when they change.

## Rules components follow

- Selected things go from `--border-width` to
  `--border-width-emphasis` without moving: draw the extra width as
  an inset `box-shadow`, or change only the colour.
- Focus: `outline: var(--focus-width) solid var(--focus);
  outline-offset: var(--focus-offset)`.
- Nested corners subtract the outer element's border width as well
  as the gap (see `../radius/README.md`).
