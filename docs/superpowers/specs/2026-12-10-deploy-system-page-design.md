# Design: deploy the design-system page with the site

Follows `2026-12-10-site-as-source-design.md`.

## Why

Developers building with a design system need its reference next to
the site: the system page (tokens, type, colour, icons, the settings
behind them) and the tools' preview pages (colour swatches, the
typography reference). Today these exist only under `design-bench dev`.

## Decided (Tim)

- `build` also writes the system page into the deploy output, with the
  tool preview pages, for developers building with the system.
- Approach A: no bundler. The page's own scripts and its two libraries
  (`yaml`, `culori`) are copied as they are, and an import map in the
  deployed HTML tells the browser where the libraries are.

## Layout

```
dist/
  index.html, styles.css, stylesheets/…     the site (as now)
  system/
    index.html          the system page; import map for yaml, culori
    main.js wait.js scroll.js
    vendor/yaml/…       yaml's browser build (node_modules/yaml/browser)
    vendor/culori.mjs   culori's ESM build (bundled/culori.min.mjs)
    config/<tool>.yaml  copied; the page reads them as in dev
    imagery/<n>-960.webp  the sample photos the page shows
    imagery/CREDITS.md  the photo credits, if the project has them
    preview/<tool>/<file>  .preview/ pages, CSS links rewritten
```

## Claude's calls

- One page, two sets of paths. `systemHtml(dirs, paths)` writes the
  page's stylesheet links and a `design-bench-paths` meta tag that
  `main.js` reads for every fetch (stylesheets, config, imagery,
  previews). Dev passes the current root-relative paths; `build`
  passes paths relative to `dist/system/`. No other `main.js` change.
- The system page lists the preview pages (a "Previews" section) in
  both dev and the deployed copy, so developers can find them.
- Previews are copied with their CSS links rewritten from
  `../../site/stylesheets/` to `../../../stylesheets/`, a fixed prefix.
- `dev` also serves the system page at `/site/system/`, and the starter
  page's button links `system/`, so the same link works in dev and in
  `dist/`.
- Only `*-960.webp` photos are copied: the page uses no other size.
- The system page is written after `site/` is copied, so a user's own
  `site/system/` folder would be replaced in `dist/`; `build` prints a
  warning if `site/system/` exists.

## Approaches

A (picked): copy scripts and library builds, add an import map. B:
bundle the page with `vite build` into one minified file; rejected for
now because it adds a bundling stage to a `build` that is
deliberately a plain copy.

## Non-goals

- Minifying or bundling; a search index; deploying `.preview/` pages
  anywhere but under `system/preview/`.
