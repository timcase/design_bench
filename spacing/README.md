# Spacing

Builds spacing tokens for a project from its `config/typography.yaml`
scale.

    npm install              # once
    npm run build            # every example project
    npm run build -- corpo   # one example project
    npm test

Output: `site/stylesheets/spacing/tokens.css` in the project folder.
Load it after the typography tokens.
`index.html` is a test bench for trying settings; serve the `design`
folder to use it (it loads fonts from `../typography/dist`, which is no longer
built; the bench moves with the system page).

## Project file

`template.yaml` shows every setting in use, with comments on what
each does. It is `config/spacing.yaml`; `npx design-bench init`
writes it.

One `config/spacing.yaml` file per project, `#` for comments. Every
line is optional; the type scale comes from `config/typography.yaml`:

    density: default      # compact, default, comfortable, spacious,
                          # or a number from 0.75 to 1.5
    ratio: 1.44           # optional override at 1240px
    ratio mobile: 1.3     # optional override at 360px

## How the scale is made

- `--space-0` is the body font size from `config/typography.yaml`.
- Each step up multiplies by the spacing ratio. By default that is the
  type ratio, squared when the 1240px type ratio is below 1.3. With or
  without an override, the ratio is kept from 1.3 to 1.6 and at least
  the type ratio, at both screen sizes.
- Steps 0 to 5 are fluid between 360px and 1240px screens.
  `--space-000` and `--space-00` are fixed at the midpoint, rounded to
  an even px.
- `--space-detail-1` to `-3` (2, 4, 8px) are for details inside
  components and ignore density.

## Density

`--density` multiplies the layout scale. Set a preset on any element
to change spacing inside it:

    <section data-density="compact">…</section>

| Preset      | ×   | For |
|-------------|-----|-----|
| compact     | 0.8 | dashboards, admin tools, tables, dense lists |
| default     | 1.0 | most product UI |
| comfortable | 1.2 | articles, docs, help centres |
| spacious    | 1.4 | landing pages, marketing, onboarding |

## Layout primitives

Spacing is meant for Every Layout primitives, which default to
`--space-1`. Keep the space inside a group smaller than the space
between groups.

## Browser support

`--space-000` and `--space-00` use CSS `round()` (2024 browsers).
