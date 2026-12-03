# Sizing

Writes a project's sizes as CSS tokens. What each choice means and
why the rest is decided for you: `sizing_decisions.md`.

## A project

To start one, copy `template.yaml`: it shows every setting in use,
with comments on what each does and which are required.

    cp template.yaml projects/<name>.yaml

One `projects/<name>.yaml` file per project:

    typography: corpo     # ../typography/projects/corpo.yaml
    target: small         # small, medium or large, or 24px to 80px
    page: full            # narrow, medium or full

`target` and `page` default to medium, so a typical file needs only
the `typography:` line.

## Build and test

    npm install               # once
    npm run build             # every project
    npm run build -- corpo    # one project
    npm test

`npm run build` writes `dist/<name>/tokens.css`. Load it after the
typography and spacing tokens.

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
