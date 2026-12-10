# Design: design systems as their own project folders

## Verification (for the eventual build)

- In an empty temp folder: `npm i -D file:<design_bench>`,
  `npx design-bench init` → `config/` has the eleven templates.
- `npm run dev` → `/system` shows the system; edit
  `config/typography.yaml` → spacing, sizing, radius rebuild, page
  updates without a manual refresh; a broken YAML shows an overlay
  and keeps the last good CSS.
- `npm run build` → `dist/system.css` plus per-tool files.
- In design_bench: every tool's tests pass against `examples/*`;
  repo-root dev mode serves the comparison pages for all four
  examples; `examples/corpo` `/site` serves the moved dashboard.

## Intent and why

Today a design system's settings are spread over eleven tool folders
inside design_bench (`typography/projects/corpo.yaml`,
`color/palette/corpo.yaml`, …). Each tool is built by hand and the
results are viewed by serving the repo root with
`python3 -m http.server` and opening `system/?project=corpo`.

Tim wants a design system to be a project of its own:

1. **Real work.** A folder like `~/buggy` holds one system's config,
   produces its CSS and assets, and later holds a **starter kit**: a
   simple one-page HTML site built from that output, also hot
   reloading.
2. **Faster experiments.** Save a config file, see the result in the
   browser right away.
3. **Clean separation.** One project's config in one place;
   design_bench becomes only the tool. The system will grow more
   concepts, so adding one must stay cheap.

## Goals

- `npx design-bench init` in an empty folder writes `config/` with the
  eleven commented templates: `borders color elevation icons imagery
  layout motion radius sizing spacing typography` `.yaml`, plus a
  `package.json` with `dev` and `build` scripts.
- `npm run dev` opens the design-system page at `/system`; saving any
  config rebuilds only the tools it affects, in dependency order, and
  the page updates (CSS swapped in place where possible).
- `npm run build` writes `dist/`: the system's package of CSS and
  assets, a stable layout the starter kit (and anything else) uses.
- The starter kit lives inside the project (`site/`), served by the
  same dev server at `/site`, and updates both when its own files
  change and when a config change rebuilds `dist/`. (Building the
  starter kit itself is a later project; this one only makes room for
  it: `/site` serves `site/index.html` if present.)
- Adding a new tool later means adding its folder and registering it
  in one place, not editing hand-written lists in several files.

## Non-goals

- The starter kit's content and design.
- Publishing design_bench to the npm registry.
- A GUI for editing configs: editing YAML stays the interface.
- Multiple design systems in one project folder.

## Anti-goals (failure even if it works)

- A project folder that only works when design_bench sits next to it
  or is run from inside design_bench.
- Saving one config file and waiting for every tool to rebuild, or
  having to refresh by hand.
- Config files that still name other projects (`typography: corpo`)
  when there is only one system in the folder.
- A `dist/` whose layout shifts with design_bench internals, breaking
  the starter kit.

## Constraints (from the code today)

- **Eleven separate packages**, each with its own `package.json`,
  `node_modules`, `scripts/build.ts` (run directly by Node 26 as
  TypeScript) and tests (`node --test` for most; vitest for color and
  typography).
- **Tools read each other.** Spacing, sizing and radius read the
  typography config; radius also reads sizing; typography reads
  color's built `dist/`; elevation and icons read borders; imagery
  reads color, borders and elevation (`imagery/src/inputs.ts` imports
  other tools' `src/` directly). Builds therefore have an order:
  color → typography → spacing, sizing → radius; borders → elevation
  → icons, imagery; motion and layout stand alone.
- **Cross-references by name** in configs: `typography: corpo`,
  `palette: corpo`, `sizing: corpo`. Today's `parseProject` functions
  require some of these.
- **Color is the odd one out:** input lives in `palette/<name>.yaml`,
  not `projects/`; extra outputs `dashboard.html`, `swatches.html`.
- **Downloads:** typography fetches fonts into `typography/cache/`;
  icons downloads Iconify sets into `icons/cache/` and reads Font
  Awesome Pro / Streamline from `~/nas/varied/assets` (overridable by
  `FA_PRO_DIR`, `STREAMLINE_DIR`).
- **The system page** (`system/index.html`, ~1000 lines) hard-codes
  the project list, the tool list, `../<tool>/dist/<name>/` CSS paths,
  `../<tool>/projects/<name>.yaml` config paths, and imports `yaml` and
  `culori` out of two tools' `node_modules`.
- Extra preview pages exist: typography's `blog.html`,
  `dashboard.html`, `reference.html`; color's `dashboard.html`,
  `swatches.html`; `previews/corpo/dashboard.html`.
- House style: 80-column lines, plain TypeScript run by Node, few
  dependencies.

## Approaches

- **A (picked): installed per project.** The project lists
  design_bench as a dev dependency; a `design-bench` command does
  `init`, `dev` and `build`. Most work up front (one front door over
  eleven tools); the project stands on its own.
- **B: run from design_bench**, `npm run dev -- ~/buggy`. Least work,
  but the project only works with design_bench checked out and run
  from there, which fails "real work".
- **C: a globally linked command.** Every project silently follows
  the latest tool code; old systems change under you.

Live reload: **Vite (picked)** over a hand-written Node watcher. Vite
swaps CSS without a page reload and gives the starter kit ordinary
HMR; cost is one sizable dependency. The watcher had no dependencies
but full reloads only and a dev server to maintain.

Tim picked A and Vite.

## Decided

- Project folder layout:
  ```
  buggy/
    package.json    devDependency design-bench; scripts dev, build
    config/         the eleven .yaml files
    imagery/        sample photos: orig/ plus generated sizes
    site/           starter kit (later; optional)
    dist/           built package (generated, gitignored)
  ```
- One dev server, two places: `/system` (the design-system page) and
  `/site` (the starter kit).
- Config files drop cross-project references; tools read the sibling
  config in the same `config/` folder.
- The four existing systems (corpo, industrial, playground,
  automotive_blog) move into design_bench as `examples/<name>/` —
  project folders in the new shape that double as test fixtures,
  dogfood, and inputs to the comparison pages.
- **Install by `file:` link.** A project's `package.json` has
  `"design-bench": "file:../design_bench"` (or wherever it lives).
  npm symlinks it, so Node 26 runs the `.ts` sources directly — no
  compile step, house style kept. (Node refuses to strip types inside
  `node_modules` for copied packages, which a git-URL install would
  hit.) Trade-off accepted: a project follows the current checkout;
  pin by checking out a tag. Version pinning by git URL is deferred.
- **Comparison pages are kept.** The pages that show all four systems
  side by side — `index.html` in borders, elevation, icons, imagery,
  radius and spacing; `motion/explore.html`; `icons/bench/`,
  `imagery/bench/` — keep working inside design_bench. design_bench
  gets its own dev mode (e.g. `npm run dev` at the repo root) that
  builds every `examples/*` and serves these pages, which load from
  `examples/<name>/dist/` instead of `<tool>/dist/<name>/`.

## Claude's calls (correct any of these)

- **design_bench's shape:** keep the eleven tool folders, but make the
  repo one npm package (or npm workspaces under a root package) whose
  `bin` is `design-bench`. Tool code stays where it is; each tool's
  `scripts/build.ts` keeps working for its own tests.
- **A tool registry:** one module lists each tool: its name, config
  file, which tools it reads, its build function (config text in,
  files out) and which output files go in `dist/`. The build order,
  the watcher's "what to rebuild" and the system page's CSS list all
  come from it. Adding a concept = adding one entry.
- **Tools take inputs, not paths.** Each tool's build function gets
  the parsed configs (and built outputs) it depends on from the
  pipeline instead of reading `../typography/projects/<name>.yaml`
  itself. The required name fields (`typography: corpo`) are removed
  from parsers and templates.
- **dist/ layout:** `dist/<tool>/<file>` (e.g. `dist/typography/
  fonts.css`, `dist/icons/icons.svg`, `dist/typography/fonts/*`) plus
  one `dist/system.css` that imports every tool's CSS in the right
  order, so a page needs one `<link>`. Preview pages (dashboards,
  swatches, reference) are served by the dev server, not shipped in
  `dist/`.
- **Caches:** downloaded fonts and icon sets go to one shared user
  cache (`~/.cache/design-bench/`), so each new project doesn't
  re-download; `FA_PRO_DIR` / `STREAMLINE_DIR` keep working.
- **The system page:** moves into the CLI package, reads the project's
  config through the dev server instead of `../<tool>/projects/`, drops
  the project switcher (one system per folder), keeps the light/dark/
  system mode switch. Gets `yaml` and `culori` as proper imports
  rather than reaching into tools' `node_modules`.
- **Reload behaviour:** config save → rebuild affected tools → Vite
  hot-updates changed CSS; changes to SVG sprites, fonts or config
  values the page renders as text trigger a full reload of `/system`.
  A config error shows in the terminal and as an overlay on the page,
  and the last good `dist/` stays in place.
- **Imagery sample photos are project content.** They move from
  `imagery/samples/<name>/` to the project's `imagery/` folder;
  `references:` paths in `imagery.yaml` resolve from the project
  root; `design-bench samples` replaces `imagery/scripts/samples.ts`
  and makes the 480/960/1600 sizes from `imagery/orig/`. The system
  page loads them through the dev server. Each example carries its
  photos and its part of `samples/CREDITS.md`.
- **Hand-written previews are project content.**
  `previews/corpo/dashboard.html` moves to `examples/corpo/site/` and
  becomes the first page `/site` serves, rewired to `dist/` paths.
  Generated previews (typography's and color's dashboards, swatches,
  reference) stay tool output, served by the dev server.
- **`init`:** refuses to overwrite an existing `config/`; writes
  `package.json` only if missing; adds `dist/` to `.gitignore`.

## Left to the builder

- Whether workspaces or a single merged package; how tool
  `node_modules` collapse.
- Vite plugin structure and how rebuilds are debounced.
- Whether color's and typography's per-tool view scripts (`npm run
  view`) survive.
- Order of migration and how to keep tests green throughout.
