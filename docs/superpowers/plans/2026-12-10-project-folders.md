# Project Folders Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A design system lives in its own folder (`config/*.yaml`,
`dist/`, `site/`) and is built and previewed live by a `design-bench`
command installed from this repo.

**Architecture:** Every tool's build changes from "read
`projects/<name>.yaml` and sibling tools' `projects/` folders" to "read
`config/<tool>.yaml` in one project folder, write `dist/<tool>/`". A
registry in `cli/` knows each tool's inputs and outputs, so `build`
runs them in order and `dev` (a Vite server) rebuilds only what a saved
file affects. The four existing systems become `examples/<name>/`.

**Tech Stack:** Node 26 running `.ts` directly, npm workspaces, `yaml`,
`culori`, Vite (new, root dependency), `node --test` and vitest.

**Spec:** `docs/superpowers/specs/2026-12-09-project-folders-design.md`

## Global Constraints

- Lines ≤ 80 characters in every file written.
- Plain TypeScript run by Node; no compile step anywhere.
- Install is `file:` link; nothing may assume the project sits next to
  design_bench, and nothing may require running from inside the repo.
- Config file names are exactly: `borders color elevation icons
  imagery layout motion radius sizing spacing typography` + `.yaml`.
- No config names another project (`typography:`, `sizing:`,
  `palette:` cross-reference fields are removed).
- `dist/` layout is the contract: `dist/<tool>/<file>` plus
  `dist/system.css`. Preview pages are not in `dist/`.
- Shared download cache: `$XDG_CACHE_HOME/design-bench/` (default
  `~/.cache/design-bench/`); `FA_PRO_DIR`, `STREAMLINE_DIR` still work.
- Commits: 50/72 rule, imperative subject, no Conventional Commits
  prefixes, no AI attribution. Work on a branch; it lands on main as
  one squashed commit.

## Review Focus

1. **An old-style config** (`typography: corpo` in `spacing.yaml`,
   copied from a pre-change project) must fail with a message saying
   the field is gone and why, not a generic "unknown setting".
   → Task 4 and Task 2 parser tests.
2. **A missing config file** (someone deletes `motion.yaml`): that
   tool and the tools that read it fail with `no config/motion.yaml`;
   every other tool still builds. → Task 6 pipeline test.
3. **Broken YAML saved mid-edit during `dev`:** the server keeps
   running, the browser shows the error overlay, the last good `dist/`
   stays, and the next good save clears it. → Task 9 test.
4. **A font not yet in the cache** (fresh machine, new project): the
   typography build fetches it; offline it fails naming the family and
   `npx design-bench fetch "<Family>"`. → Task 4 test.
5. **`init` run twice, or in a folder with a `config/`:** refuses and
   changes nothing. → Task 7 test.

---

## Conventions every tool task follows

Stated once; Tasks 2–5 apply it to their tools.

- `parseProject(name, text)` keeps its signature. `name` is now the
  project folder's name.
- `buildProject(project, dirs: ProjectDirs, ...extras)` (types from
  Task 1). It reads any other tool's config with
  `readConfig(dirs.configDir, '<tool>')` and writes only into
  `toolOut(dirs, '<tool>')`. Preview HTML goes into
  `previewOut(dirs, '<tool>')` and links CSS relatively as
  `../../dist/<tool>/<file>`.
- `scripts/build.ts` builds `exampleProjects(REPO_ROOT, argv)`; its
  console report is unchanged.
- Project files move with `git mv <tool>/projects/<n>.yaml
  examples/<n>/config/<tool>.yaml` (color: `color/palette/<n>.yaml`).
  The `<tool>/projects/` folder is deleted.
- `template.yaml` and the tool's README drop `cp template.yaml
  projects/<name>.yaml` in favour of "this is `config/<tool>.yaml`;
  `npx design-bench init` writes it".
- Test fixtures become a temp project folder with `config/<tool>.yaml`
  files, built with `projectDirs(pathToFileURL(tmp + '/'))`.
- Tools import core by relative path
  (`../../core/src/project.ts`), the way imagery already imports
  borders. `core` and `cli` get `test: node --test tests/`.
- Each task ends with that tool's own tests green and
  `npm run build -w <tool>` succeeding for all four examples.

---

### Task 1: Root package, workspaces and core helpers

**Files:**
- Create: `package.json` (root), `core/package.json`,
  `core/src/project.ts`, `core/tests/project.test.ts`,
  `cli/package.json`, `cli/bin/design-bench.ts`
- Modify: `.gitignore` (add `.preview/`)

**Interfaces:**
- Produces (`core/src/project.ts`):
  ```ts
  export const REPO_ROOT: URL;
  export const TOOLS: readonly ToolName[]; // the 11, alphabetical
  export type ToolName = 'borders' | 'color' | /* … */ 'typography';
  export interface ProjectDirs {
    name: string; root: URL; configDir: URL; distDir: URL;
    previewDir: URL;
  }
  export function projectDirs(root: URL): ProjectDirs;
  export function readConfig(configDir: URL, tool: ToolName): string;
  export function toolOut(d: ProjectDirs, tool: ToolName): URL;
  export function previewOut(d: ProjectDirs, tool: ToolName): URL;
  export function exampleProjects(repo: URL, only: string[])
    : ProjectDirs[];
  export function cacheDir(kind: 'fonts' | 'icons'): URL;
  ```
  `name` = folder basename; `configDir` = `config/`, `distDir` =
  `dist/`, `previewDir` = `.preview/`. `toolOut`/`previewOut` create
  the folder.

- [ ] **Step 1: Create branch** `git switch -c project-folders`.

- [ ] **Step 2: Write failing tests** in `core/tests/project.test.ts`:
  - `projectDirs` on `file:///tmp/buggy/` → name `buggy`, configDir
    ends `buggy/config/`.
  - `readConfig` returns the text of `config/spacing.yaml`; for a
    missing file throws `/no config\/motion\.yaml/`.
  - `exampleProjects(repo, [])` lists every `examples/*/` with a
    `config/` folder, sorted; `exampleProjects(repo, ['nope'])` throws
    `/no example named nope/`.
  - `cacheDir('fonts')` with `XDG_CACHE_HOME=/x` → `file:///x/design-
    bench/fonts/`; without it → under `os.homedir()/.cache`.

- [ ] **Step 3: Run** `node --test core/tests/` → FAIL (module missing).

- [ ] **Step 4: Implement `core/src/project.ts`** per Interfaces.

- [ ] **Step 5: Root `package.json`**: name `design-bench`, `private:
  true`, `type: module`, `workspaces` = `core`, `cli` and the 11 tool
  folders, `bin: { "design-bench": "cli/bin/design-bench.ts" }`,
  scripts `test` = `npm test --workspaces --if-present`, `dev` =
  `node cli/bin/bench.ts` (Task 10). `cli/bin/design-bench.ts` starts
  with `#!/usr/bin/env node` and for now prints usage
  (`init | build | dev | samples | fetch`) and exits 1 on unknown
  commands. Run `npm install` at the root; delete tools'
  `package-lock.json` files in favour of the root lock.

- [ ] **Step 6: Verify** `node --test core/tests/` → PASS;
  `npm test` → every tool's existing tests PASS.

- [ ] **Step 7: Verify the install model.** In the scratchpad:
  `mkdir buggy && cd buggy && npm init -y && npm i -D
  file:/home/tcase/Sites/design_bench && npx design-bench` → prints
  usage (proves Node strips types through the `file:` symlink). If it
  fails with `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`, stop and
  report: the spec's install decision depends on this.

- [ ] **Step 8: Commit** "Add root workspace and project folder helpers".

---

### Task 2: Standalone tools — borders, motion, layout

**Files:** in each of `borders/`, `motion/`, `layout/`: `src/build.ts`,
`scripts/build.ts`, `template.yaml`, `README.md`, `tests/*.test.ts`;
`git mv` their `projects/*.yaml` into `examples/<n>/config/`.

**Interfaces:**
- Consumes: Task 1 core.
- Produces: `buildProject(project, dirs: ProjectDirs)` for each;
  outputs `dist/borders/tokens.css`, `dist/motion/tokens.css`,
  `dist/layout/{tokens,layout}.css`. `layout`'s old
  `(project, distDir)` signature is replaced.

- [ ] **Step 1:** Rewrite each tool's `build.test.ts` fixtures to a temp
  project folder; assert output at `dist/<tool>/tokens.css` (not
  `dist/<name>/`). Layout's CSS comment must cite
  `config/layout.yaml`, not `projects/<name>.yaml`.
- [ ] **Step 2:** Run each tool's tests → FAIL on paths.
- [ ] **Step 3:** Apply the Conventions to the three tools; `git mv`
  the twelve files.
- [ ] **Step 4:** Tests PASS; `npm run build -w borders` (and motion,
  layout) build all four examples.
- [ ] **Step 5: Commit** "Build borders, motion and layout per folder".

---

### Task 3: Color

**Files:**
- Create: `color/src/build.ts` (moved out of `scripts/build.ts`),
  `color/tests/build.test.ts`
- Modify: `color/scripts/build.ts`, `color/src/brand.ts`
  (`paletteFiles`, `PALETTE_DIR` removed), `color/template.yaml`,
  `color/README.md`
- Move: `color/palette/<n>.yaml` → `examples/<n>/config/color.yaml`;
  `color/primary_color` stays (tool notes).

**Interfaces:**
- Produces: `buildColor(dirs: ProjectDirs, options: { minimums:
  boolean }): { warnings: string[] }` writing
  `dist/color/{tokens,semantic}.css` and
  `.preview/color/{swatches,dashboard}.html`. `readPalette(url)` keeps
  its signature. `scripts/build.ts` also writes `color/dist/index.html`
  linking each example's `.preview/color/swatches.html` (repo-only
  index; `npm run view` keeps working).

- [ ] **Step 1:** vitest `build.test.ts`: temp project with the corpo
  palette → `dist/color/tokens.css` and `semantic.css` exist;
  `dist/color/` holds no `.html`; `.preview/color/dashboard.html`
  links `../../dist/color/semantic.css`.
- [ ] **Step 2:** `npm test -w color` → FAIL.
- [ ] **Step 3:** Move `buildPalette`, `buildScales`, `modesFor` and
  helpers into `src/build.ts` behind `buildColor`; warnings returned,
  printed by the script. Move palettes; update template/README.
- [ ] **Step 4:** `npm test -w color` and `npm run typecheck -w color`
  PASS; `npm run build -w color` builds four examples.
- [ ] **Step 5: Commit** "Build color per project folder".

---

### Task 4: Typography and its readers — spacing, sizing, radius

These move together so no script reads a half-moved typography.

**Files:**
- Typography: `src/build.ts`, `src/project.ts` (drop `palette`),
  `src/fonts.ts`, create `src/fetch.ts` (from `scripts/fetch.ts`),
  `scripts/build.ts`, `scripts/fetch.ts`, `src/pages.ts`, template,
  README, tests.
- Spacing, sizing: `src/build.ts`, `src/project.ts` (drop
  `typography`), scripts, templates, READMEs, tests.
- Radius: `src/build.ts`, `src/project.ts` (drop `sizing`), scripts,
  template, README, tests.

**Interfaces:**
- Consumes: Task 1 core; Task 3 output `dist/color/semantic.css`.
- Produces:
  - `typography.buildProject(project, dirs, { cacheDir: URL })` →
    `dist/typography/{fonts,tokens,semantic,base}.css`,
    `dist/typography/fonts/*`; previews `blog`, `dashboard`,
    `reference` `.html` → `.preview/typography/`. Uses color's
    `semantic.css` from `dirs.distDir` when it exists (the old
    optional `palette:` behaviour, now implicit).
  - `fetchFamily(family: string, cacheDir: URL): Promise<void>` in
    `typography/src/fetch.ts`; `readFacts` callers fetch on a cache
    miss then retry once.
  - spacing/sizing/radius `buildProject(project, dirs)`, reading
    `readConfig(dirs.configDir, 'typography')` (radius also
    `'sizing'`).
  - Each of the four parsers, on a removed field (`palette`,
    `typography`, `sizing`), throws exactly:
    `` `${key}: is no longer used; each project folder has one ` +
    `${key === 'palette' ? 'color' : key}.yaml, read automatically` ``

- [ ] **Step 1: Failing tests.**
  - spacing/sizing/radius `build.test.ts`: fixtures become
    `config/typography.yaml` (+ `config/sizing.yaml` for radius) in one
    temp folder. Radius keeps `{ mobile: 56, desktop: 63 }` for
    `scale: 18px 1.5 / scale mobile: 16px 1.25` + `target: large`.
  - Each `project.test.ts`: `parseProject('x', 'typography: corpo')`
    (spacing) throws `/is no longer used/`; same for sizing's
    `typography:`, radius's `sizing:`, typography's `palette:`.
  - Each `template.test.ts`: "unedited holds only the required
    settings" now compares against `parseProject('template', '')`
    (spacing, sizing); radius likewise.
  - Typography: build with an empty cache dir and a stubbed
    `fetchFamily` → called once with the family, build succeeds;
    stub that throws → error matches
    `/npx design-bench fetch "Inter"/`.
- [ ] **Step 2:** Run the four tools' tests → FAIL.
- [ ] **Step 3:** Apply Conventions; strip the cross-reference lines
  from the 16 moved files; `typography` uses `cacheDir('fonts')`.
  Copy the existing local cache once:
  `cp -rn typography/cache/. ~/.cache/design-bench/fonts/`.
- [ ] **Step 4:** All four tools' tests and typography's
  `typecheck` PASS; each tool's `npm run build` builds four examples
  (color built first).
- [ ] **Step 5: Commit** "Build typography and its readers per folder".

---

### Task 5: Borders' readers — elevation, icons, imagery

**Files:**
- Elevation, icons: `src/build.ts`, scripts, templates, READMEs, tests.
- Icons: `src/sources.ts` (`defaultDirs` cache → `cacheDir('icons')`).
- Imagery: `src/build.ts`, `src/inputs.ts`, `src/palette.ts`,
  `scripts/build.ts`, `scripts/samples.ts`, template, README, tests.
- Move: `imagery/samples/<n>/` → `examples/<n>/imagery/`;
  `imagery/samples/CREDITS.md` entries split into
  `examples/<n>/imagery/CREDITS.md`. `samples/critters/`,
  `samples/logos/` stay (bench material).

**Interfaces:**
- Consumes: Task 1 core; Task 2 borders parser; Task 3 color config.
- Produces:
  - `elevation.buildProject(project, dirs)`; `icons.buildProject(
    project, dirs, sources)` → `dist/icons/{tokens,icons}.css`,
    `dist/icons/icons.svg`; `imagery.buildProject(project, dirs)` →
    `dist/imagery/{tokens,imagery}.css`, `dist/imagery/pattern.svg`.
  - `readLines(configDir: URL)`, `readDepth(configDir: URL)`,
    `readPalette(configDir: URL)` in imagery (name params dropped).
  - `makeSamples(projectRoot: URL, only?: string[])` in
    `imagery/src/samples.ts`: reads `imagery/orig/`, writes
    `imagery/<n>-{480,960,1600}.{jpg,webp}` and `-preview.jpg` beside
    it. Used by Task 7's `samples` command.
  - `references:` entries are paths from the project root
    (`imagery/hero-960.jpg`); a missing file throws
    `` `references: ${path} not found` ``.

- [ ] **Step 1: Failing tests:** fixtures as one temp project folder;
  imagery `build.test.ts` and `project.test.ts` read
  `examples/<n>/config/imagery.yaml` instead of `projects/`; a
  reference to a missing file throws `/references: .* not found/`;
  icons' `defaultDirs` cache equals `cacheDir('icons')`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Apply Conventions; move samples; rewrite the corpo,
  industrial, playground, automotive_blog `references:` to
  `imagery/…`. Copy cache once:
  `cp -rn icons/cache/. ~/.cache/design-bench/icons/`.
- [ ] **Step 4:** Tests PASS; the three builds succeed for all four
  examples.
- [ ] **Step 5: Commit** "Build elevation, icons and imagery per folder".

---

### Task 6: Tool registry, pipeline and `design-bench build`

**Files:**
- Create: `cli/src/tools.ts`, `cli/src/pipeline.ts`,
  `cli/src/commands/build.ts`, `cli/tests/pipeline.test.ts`
- Modify: `cli/bin/design-bench.ts`

**Interfaces:**
- Consumes: every tool's `parseProject`/`buildProject` (Tasks 2–5).
- Produces:
  ```ts
  // cli/src/tools.ts — the one place a new concept is registered
  export interface Tool {
    name: ToolName;
    reads: ToolName[];        // configs or outputs it depends on
    css: string[];            // dist/<tool>/ files, link order
    build(dirs: ProjectDirs): Promise<string[]>; // notes/warnings
  }
  export const REGISTRY: Tool[];
  // cli/src/pipeline.ts
  export function buildOrder(tools?: Tool[]): Tool[];   // topo
  export function affected(changed: ToolName[]): Tool[]; // +dependents
  export interface BuildResult {
    built: ToolName[]; failed: { tool: ToolName; error: Error }[];
    skipped: ToolName[];      // depend on a failed tool
    changed: string[];        // dist paths whose bytes changed
  }
  export function runBuild(dirs: ProjectDirs, tools: Tool[])
    : Promise<BuildResult>;
  export function writeSystemCss(dirs: ProjectDirs): void;
  ```
  `reads`: color [], typography [color], spacing [typography], sizing
  [typography], radius [sizing, typography], borders [], elevation
  [borders], icons [borders], imagery [color, borders, elevation],
  motion [], layout []. `css` order follows today's
  `system/index.html` link order. `dist/system.css` = one `@import`
  per registry CSS file in that order.

- [ ] **Step 1: Failing tests:**
  - `buildOrder()` puts color before typography before radius, borders
    before imagery; contains all 11 once.
  - `affected(['typography'])` names = typography, spacing, sizing,
    radius (in order); `affected(['borders'])` = borders, elevation,
    icons, imagery.
  - `runBuild` on a copy of `examples/corpo` with `config/motion.yaml`
    deleted: `failed` = motion with `/no config\/motion\.yaml/`;
    `built` has the other 10.
  - `runBuild` with broken `typography.yaml`: typography failed;
    spacing, sizing, radius in `skipped`; their existing `dist` files
    unchanged.
  - `writeSystemCss` output's imports match `REGISTRY` CSS order.
- [ ] **Step 2:** `node --test cli/tests/` → FAIL.
- [ ] **Step 3:** Implement; `changed` compares file bytes before and
  after each tool. `design-bench build [dir]` builds the folder (cwd
  default), writes `system.css`, prints notes, exits 1 on any failure.
- [ ] **Step 4:** Tests PASS; `node cli/bin/design-bench.ts build
  examples/corpo` exits 0 and writes `examples/corpo/dist/system.css`.
- [ ] **Step 5: Commit** "Add tool registry and build command".

---

### Task 7: `init`, `samples` and `fetch` commands

**Files:**
- Create: `cli/src/commands/{init,samples,fetch}.ts`,
  `cli/tests/init.test.ts`, `README.md` (root: the buggy workflow)
- Modify: `cli/bin/design-bench.ts`; `typography/scripts/fetch.ts`,
  `imagery/scripts/samples.ts` become thin wrappers.

**Interfaces:**
- Consumes: `REGISTRY`, each tool's `template.yaml`, `fetchFamily`,
  `makeSamples`.
- Produces: `init(root: URL): { wrote: string[] }`, throwing
  `config/ already exists; nothing changed` if `config/` exists.

- [ ] **Step 1: Failing tests** (`init.test.ts`, temp dir):
  - empty folder → `config/` holds exactly the 11 files, each
    byte-equal to its tool's `template.yaml`; `package.json` created
    with scripts `dev: "design-bench dev"`, `build: "design-bench
    build"`; `.gitignore` contains `dist/` and `.preview/`.
  - existing `package.json` with `scripts.dev = "x"` → kept; `build`
    added; other fields untouched.
  - second `init` → throws `/already exists; nothing changed/`, no
    file's mtime changes.
  - fresh `init` then `runBuild` on all tools → no failures (the
    templates build as they are).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; `samples [names]` calls `makeSamples(cwd)`;
  `fetch <Family…>` calls `fetchFamily(f, cacheDir('fonts'))`. Write
  the README (init, dev, build, dist layout, examples, caches).
- [ ] **Step 4:** Tests PASS.
- [ ] **Step 5: Commit** "Add init, samples and fetch commands".

---

### Task 8: System page in the CLI

**Files:**
- Move: `system/index.html` → `cli/system/index.html`, its inline
  script → `cli/system/main.js`.
- Test: `cli/tests/system-page.test.ts`

**Interfaces:**
- Consumes: `REGISTRY` (CSS list).
- Produces: `systemHtml(dirs: ProjectDirs): string` in
  `cli/src/system.ts`: the page with one `<link rel="stylesheet"
  href="/dist/<tool>/<file>">` per registry CSS file, project name
  in `<title>` and a `<meta name="design-bench-project">`, and
  `<script type="module" src="/@fs/<abs>/cli/system/main.js">`.

Page changes: the project switcher and `PROJECTS` go; mode switch
stays; configs load from `/config/<tool>.yaml`; icons sprite from
`/dist/icons/icons.svg`; sample photos from `/imagery/<n>-960.webp`;
`yaml` and `culori` are bare imports (root `package.json` lists both).

- [ ] **Step 1: Failing test:** `systemHtml` for a project named
  `buggy` has `<title>Buggy · Design system</title>`, a link per
  registry CSS file in order, no `data-src`, no `../`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; `grep -n "\.\./\|PROJECTS" cli/system/*`
  returns nothing.
- [ ] **Step 4:** Test PASSES.
- [ ] **Step 5: Commit** "Move the system page into the CLI".

---

### Task 9: `design-bench dev`

**Files:**
- Create: `cli/src/commands/dev.ts`, `cli/src/vite-plugin.ts`,
  `cli/tests/dev.test.ts`
- Move: `previews/corpo/dashboard.html` →
  `examples/corpo/site/index.html`, rewired to `/dist/system.css`
  and `/dist/<tool>/` paths (keeps its Google Fonts link).

**Interfaces:**
- Consumes: `runBuild`, `affected`, `writeSystemCss`, `systemHtml`.
- Produces: `startDev(root: URL, port?: number): Promise<ViteDevServer>`
  and `designBench(dirs): Plugin`. Behaviour:
  - startup: full build, then serve. `/system/` → `systemHtml` via
    `server.transformIndexHtml`; `/preview/<tool>/<f>` →
    `.preview/`; `/site/` is ordinary Vite (root = project folder).
  - `server.fs.allow` = project root + repo root;
    `server.watch.ignored` = `dist/**`, `.preview/**`.
  - on `config/<tool>.yaml` change (debounced): `runBuild(affected)`,
    `writeSystemCss`; for changed `.css` send Vite `css-update`
    (also for `/dist/system.css`); send `full-reload` with
    `path: '/system/'`; if a changed file is not CSS, full-reload all.
  - on failure: log to terminal, send Vite `error` payload (overlay);
    the next successful build sends `full-reload` (clears overlay).
  - `/site` must show new CSS without a manual refresh after a config
    save, including styles reached through `system.css` `@import`s
    (if the browser keeps imported sheets cached, give imports a
    `?v=<build time>` query in dev only).

- [ ] **Step 1: Failing tests** (`dev.test.ts`, temp copy of
  `examples/corpo`, real server on a free port):
  - `GET /system/` → 200, contains `Corpo · Design system`.
  - `GET /dist/system.css` → 200.
  - Rewrite `config/spacing.yaml` density to `spacious` → within 5 s
    `dist/spacing/tokens.css` changes; `dist/color/tokens.css` mtime
    unchanged.
  - Write `scale: [` into `config/typography.yaml` → server still
    answers `GET /system/`; `dist/typography/tokens.css` unchanged;
    a captured ws message has `type: 'error'`. Restore the file →
    a `full-reload` message follows.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; add `vite` to root dependencies.
- [ ] **Step 4:** Tests PASS. Manually: `node cli/bin/design-bench.ts
  dev examples/corpo`, open `/system/` and `/site/`, change
  `config/radius.yaml` roundness; `/site` updates without reload,
  `/system` reloads at the same scroll position.
- [ ] **Step 5: Commit** "Add a live dev server for project folders".

---

### Task 10: Comparison pages and repo-root bench mode

**Files:**
- Create: `cli/bin/bench.ts`
- Modify: `borders/index.html`, `elevation/index.html`,
  `icons/index.html`, `imagery/index.html`, `motion/index.html`,
  `motion/explore.html`, `radius/index.html`, `spacing/index.html`,
  `icons/bench/*`, `imagery/bench/*`, `typography/src/pages.ts`
  (index page links)
- Delete: `system/`, `previews/`

**Interfaces:**
- Consumes: `exampleProjects`, `runBuild`, `affected`, Task 9 plugin
  logic (reuse its rebuild-and-notify function, one per example).
- Produces: `npm run dev` at the repo root: builds every example,
  serves the repo root with Vite, rebuilds the right example on a
  save under `examples/<n>/config/`. Path rewrite rule in the pages:
  `../<tool>/dist/<n>/` → `../examples/<n>/dist/<tool>/`;
  `../<tool>/projects/<n>.yaml` → `../examples/<n>/config/<tool>.yaml`;
  `../color/palette/<n>.yaml` → `../examples/<n>/config/color.yaml`;
  `../imagery/samples/<n>/` → `../examples/<n>/imagery/`.
  `npm run system -- corpo` runs `design-bench dev examples/corpo`.

- [ ] **Step 1:** List every old path (expect a non-empty result):
  ```bash
  grep -rnE '\.\./[a-z]+/(dist|projects|palette|samples)/' . \
    --include=*.html --include=*.js --exclude-dir=node_modules \
    --exclude-dir=examples
  ```
- [ ] **Step 2:** Rewrite paths; add `bench.ts` and root scripts;
  delete `system/` and `previews/`.
- [ ] **Step 3:** Step 1's grep returns nothing except
  `samples/critters` and `samples/logos`.
- [ ] **Step 4:** `npm run dev`; open each comparison page; every
  example's fonts, colours and icons load (browser network panel: no
  404s). Edit `examples/playground/config/motion.yaml`;
  `motion/index.html` shows the change.
- [ ] **Step 5:** `npm test` at the root → all PASS.
- [ ] **Step 6: Commit** "Serve comparison pages from the examples".

---

### Task 11: End to end in a new folder

- [ ] **Step 1:** Scratchpad: `mkdir buggy && cd buggy && npm init -y
  && npm i -D file:/home/tcase/Sites/design_bench && npx design-bench
  init` → 11 files in `config/`.
- [ ] **Step 2:** `npm run build` → exit 0; `dist/system.css` and
  `dist/<tool>/` for all 11; no `.html` under `dist/`.
- [ ] **Step 3:** `npm run dev`; `/system/` renders; edit
  `config/typography.yaml` → spacing, sizing, radius rebuild (terminal)
  and the page updates; break the YAML → overlay; fix → clears.
- [ ] **Step 4:** Add `site/index.html` linking `/dist/system.css`;
  `/site/` hot-updates on a config save.
- [ ] **Step 5:** Fix anything found, with a test in the owning task's
  test file, and commit.
