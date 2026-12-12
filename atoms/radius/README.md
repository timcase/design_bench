# Radius

Writes a project's corner radii as CSS tokens. What each choice means
and why the rest is decided for you: `radius_decisions.md`.

## A project

`template.yaml` shows every setting in use, with comments on what
each does. It is `config/radius.yaml`; `npx design-bench init`
writes it.

One `config/radius.yaml` file per project. The control height comes
from `config/sizing.yaml` and `config/typography.yaml`:

    roundness: small      # none, small, medium, large or full

`roundness` defaults to medium.

## Build and test

    npm install               # once
    npm run build             # every example project
    npm run build -- corpo    # one example project
    npm test

`npm run build` writes `site/stylesheets/radius/tokens.css` in each
project. Load it after the spacing and sizing tokens.

## Tokens

| Token | Use for |
|-------|---------|
| `--radius-detail` | Checkboxes, tags, badges, tooltips, menu items |
| `--radius-control` | Buttons, text fields, dropdowns, tabs |
| `--radius-container` | Cards, panels, dialogs, popovers, alerts |
| `--radius-round` | Circles (radios, avatars) and pill ends: 999px |

Each radius is a share of sizing's `--control-height`, rounded to
whole px, so it follows the target, screen size and `data-density`.
The control height for the build summary and the header comment is
worked out with the sizing tool's own code (`../sizing/src`).

## Rules components follow

From `radius_decisions.md`:

- Anything whose text can wrap onto a second line is a container.
- Inner corner = outer radius minus the outer element's border and
  the gap, never below 0: `max(0px, calc(var(--radius-container) -
  var(--border-width) - <gap>))`. Leave out the border width when the
  outer element has none.
- Checkboxes: `min(var(--radius-detail), 25%)`, so they never become
  circles. Radios and person avatars: `50%`.
- Organisation logos: `min(var(--radius-container), 25%)`, so a
  company never looks like a person.
- A side that touches the screen edge or another panel is square.

## Test bench

`index.html` shows Corpo and Playground with their real colour, type,
spacing, sizing and borders tokens and lets you switch the roundness.
It has its own copy of the shares so it can switch live; keep it in
step with `src/radius.ts`.

From the repo root, `npm run dev` builds every example and serves the
page, rebuilding when an example's config changes:

    npm run dev
    # http://localhost:5173/radius/?project=corpo&roundness=small

`npm run system -- <name>` shows one example's whole system instead.
