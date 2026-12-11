# Deploy System Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `design-bench build` writes the design-system page and the
tool preview pages into `dist/system/`, working from any static path.

**Architecture:** The system page reads all its paths from a meta tag
that `systemHtml` writes; dev and build pass different paths. `build`
copies the page's scripts, the `yaml`/`culori` browser builds (mapped
with an import map), configs, 960px photos and rewritten previews.

**Tech Stack:** Node 26 TypeScript, Vite (dev only), node:test.

**Spec:** `docs/superpowers/specs/2026-12-10-deploy-system-page-design.md`

## Global Constraints

- Lines ≤ 80 characters; plain TypeScript run by Node; no bundler.
- Deploy layout exactly as the spec's Layout block.
- No root-relative (`/…`) URL may appear in anything under
  `dist/system/` (HTML attributes, fetch paths in the meta tag).
- Commits: 50/72, imperative, no prefixes, no AI attribution; branch
  `project-folders`.

## Review Focus

1. `dist/` served from a sub-path (e.g. `/buggy/dist/`): the system
   page, its icons, photos and previews all load. → Task 2 test checks
   no root-relative URLs; controller checks in a browser.
2. A project with no `imagery/` folder or no photos: build succeeds and
   the page falls back as it does in dev. → Task 2 test.
3. A project whose tools produced no preview pages: no Previews section
   (or an empty one), no broken links. → Task 1 test.
4. The deployed page loaded from `file://`? Not supported (fetch of
   local files is blocked) — out of scope; README says to serve it.
5. `site/system/` already exists: build warns and the system page wins
   in `dist/`. → Task 2 test.

---

### Task 1: System page reads its paths from the page

**Files:**
- Modify: `cli/src/system.ts`, `cli/system/index.html`,
  `cli/system/main.js`, `cli/src/vite-plugin.ts` (route
  `/site/system/` to the same page), `cli/templates/site.html` (button
  `href="system/"`), `examples/corpo/site/index.html` if it links the
  system page, `cli/tests/system-page.test.ts`, `cli/tests/dev.test.ts`.

**Interfaces:**
- Produces:
  ```ts
  export interface SystemPaths {
    sheets: string;   // stylesheets dir, ends with '/'
    config: string;   // config dir, ends with '/'
    imagery: string;  // imagery dir, ends with '/'
    preview: string;  // preview dir, ends with '/'
    script: string;   // main.js URL
  }
  export const DEV_PATHS: (dirs: ProjectDirs) => SystemPaths;
  //   sheets '/site/stylesheets/', config '/config/', imagery
  //   '/imagery/', preview '/preview/', script '/@fs<repo>/cli/system/main.js'
  export function systemHtml(dirs: ProjectDirs, paths: SystemPaths,
    opts?: { importMap?: Record<string, string> }): string;
  export function previewPages(dirs: ProjectDirs): string[];
  //   'color/swatches.html', … sorted; [] when .preview/ is absent
  ```
  The meta tag: `<meta name="design-bench-paths" content="<JSON>">`
  (HTML-escaped JSON of `{sheets, config, imagery, preview}`). When
  `importMap` is given, `systemHtml` adds
  `<script type="importmap">{"imports":…}</script>` before the module
  script. The page's Previews section lists `previewPages` as links
  `<paths.preview><page>`.

- [ ] **Step 1: Failing tests:** `systemHtml(dirs, DEV_PATHS(dirs))`
  output equals today's links (`/site/stylesheets/...`) and carries the
  meta tag; with relative paths (`sheets: '../stylesheets/'`, …) every
  `href`/`src` in the output is relative; with `importMap` the map
  precedes the module script; `previewPages` lists files under
  `.preview/` and returns `[]` without it; the Previews section is
  absent when there are none; dev `GET /site/system/` → 200 with the
  same title as `/system/`; `grep` of `cli/system/main.js` finds no
  string literal starting with `'/` or `` `/ ``.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; main.js reads the meta tag once
  (`const PATHS = JSON.parse(...)`) and uses it for the eight fetches.
- [ ] **Step 4:** `npm test` green.
- [ ] **Step 5: Commit** "Let the system page take its paths".

---

### Task 2: build writes dist/system/

**Files:**
- Create: `cli/src/deploy-system.ts`, `cli/tests/deploy-system.test.ts`
- Modify: `cli/src/commands/build.ts` (call it after the site copy,
  inside the same atomic swap), `README.md`.

**Interfaces:**
- Consumes: Task 1 `systemHtml`, `SystemPaths`, `previewPages`.
- Produces: `writeSystemPage(dirs: ProjectDirs, out: string): void`
  writing the spec's `system/` layout into `out` (the temp dist).
  Paths: `sheets '../stylesheets/'`, `config 'config/'`,
  `imagery 'imagery/'`, `preview 'preview/'`, `script 'main.js'`;
  import map `{ yaml: './vendor/yaml/index.js',
  culori: './vendor/culori.mjs' }`. Library sources resolved from
  design_bench's own install (`createRequire` on REPO_ROOT, or
  `import.meta.resolve`), never from the project's node_modules.
  Preview copy replaces every `../../site/stylesheets/` with
  `../../../stylesheets/`.

- [ ] **Step 1: Failing tests** (temp copy of examples/corpo, run
  `build`):
  - `dist/system/index.html`, `main.js`, `wait.js`, `scroll.js`,
    `vendor/culori.mjs`, `vendor/yaml/index.js`, `config/color.yaml`
    exist; an `imagery/*-960.webp` from corpo is copied and no
    `-480`/`-1600` file is.
  - no `href="/`, `src="/` in `dist/system/**/*.html`, and the meta
    tag's paths contain no leading `/`.
  - `dist/system/preview/color/swatches.html` links
    `../../../stylesheets/color/` and has no `site/stylesheets`.
  - every file `vendor/yaml/index.js` imports (relative specifiers,
    followed transitively) exists under `vendor/yaml/`.
  - a project without `imagery/` builds (exit 0).
  - with a `site/system/keep.txt`, build prints a warning naming
    `site/system/` and `dist/system/index.html` is the system page.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; README: what `dist/system/` holds, that it
  must be served (not opened from disk).
- [ ] **Step 4:** `npm test` green.
- [ ] **Step 5: Commit** "Deploy the system page with the site".
