# Sizing

Writes a project's sizes as CSS tokens. What each choice means and
why the rest is decided for you: `sizing_decisions.md`.

## A project

`template.yaml` shows every setting in use, with comments on what
each does. It is `config/sizing.yaml`; `npx design-bench init`
writes it.

One `config/sizing.yaml` file per project. The body sizes come from
`config/typography.yaml`:

    target: small         # small, medium or large, or 24px to 80px
    page: full            # narrow, medium or full

`target` and `page` default to medium, so a typical file can be
empty.

## Build and test

    npm install               # once
    npm run build             # every example project
    npm run build -- corpo    # one example project
    npm test

`npm run build` writes `site/stylesheets/sizing/tokens.css` in each
project. Load it after the typography and spacing tokens.

## Tokens

| Token | Value |
|-------|-------|
| `--page-width` | narrow 64rem, medium 80rem, full `none` |
| `--control-height` | Height of buttons, fields, tabs and rows |

`--control-height` starts at the target on a 360px screen and grows in
step with the typography body size up to 1240px. It multiplies by
spacing's `--density` (1 if spacing isn't loaded), so a
`data-density="compact"` section has smaller controls. It never goes
below 24px with a mouse or 44px on touch screens (`pointer: coarse`).

Line length (`--measure`) comes from typography's tokens.
