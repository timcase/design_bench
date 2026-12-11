# Site as Source Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tools write into `site/stylesheets/`; `scaffold` is today's
config build; a new `build` puts a deployable copy of `site/` in `dist/`.

**Architecture:** `ProjectDirs` gains `siteDir` and `stylesheetsDir`;
`toolOut` and the pipeline write there, so every tool moves at once.
Commands, the dev server and the repo's pages then follow the new path.

**Tech Stack:** Node 26 TypeScript, Vite, node:test and vitest.

**Spec:** `docs/superpowers/specs/2026-12-10-site-as-source-design.md`

## Global Constraints

- Lines ≤ 80 characters; plain TypeScript run by Node; no compile step.
- Paths, verbatim: `site/stylesheets/<tool>/<file>`,
  `site/stylesheets/system.css`, deploy folder `dist/`.
- Git-ignored in a project: `dist/`, `.preview/`, `site/stylesheets/`.
- Scripts `init` writes: `scaffold: "design-bench scaffold"`,
  `build: "design-bench build"`, `dev: "design-bench dev"`.
- Commits: 50/72, imperative, no Conventional-Commit prefixes, no AI
  attribution. Work on branch `project-folders`.

## Review Focus

1. `build` when a config is broken: copies nothing, leaves any existing
   `dist/` as it was, exits 1. → Task 2 test.
2. `build` when files were deleted from `site/`: they must not linger
   in `dist/` (dist is replaced, not merged). → Task 2 test.
3. A project from before this change (stylesheets in `dist/`, starter
   page linking `/dist/system.css`): `/site/` would lose its styles.
   `dev` warns once at start when `site/index.html` mentions
   `/dist/system.css`. → Task 3 test.
4. `dist/` must never contain `.preview/` or `config/`: only `site/`'s
   contents, at `dist/` root (`dist/index.html`, `dist/stylesheets/…`).
   → Task 2 test.
5. `dev` must not rebuild in a loop when it writes `site/stylesheets/`
   (it is inside the watched site). → Task 3 test.

---

### Task 1: Tool output moves to site/stylesheets/

**Files:**
- Modify: `core/src/project.ts`, `core/tests/project.test.ts`,
  `cli/src/pipeline.ts`, `cli/tests/pipeline.test.ts`,
  `typography/src/build.ts` (line ~110, color check),
  `typography/src/pages.ts` (preview links),
  `color/src/build.ts`, `color/templates/dashboard.html` (preview
  links), `icons/src/build.ts:34` (licence note), every tool test that
  asserts a `dist/<tool>/` path (borders, color, elevation, icons,
  layout, motion, radius, sizing, spacing, typography), `.gitignore`
  (add `examples/*/site/stylesheets/`).

**Interfaces:**
- Produces: `ProjectDirs` = `{ name, root, configDir, siteDir,
  stylesheetsDir, distDir, previewDir }` with `siteDir` = `site/`,
  `stylesheetsDir` = `site/stylesheets/`, `distDir` = `dist/` (deploy
  only). `toolOut(d, tool)` → `site/stylesheets/<tool>/`.
  `writeSystemCss(d)` → `site/stylesheets/system.css`.
  `BuildResult.changed` paths are project-relative, e.g.
  `site/stylesheets/spacing/tokens.css`. The pipeline's set-aside
  folder lives beside the tool folder inside `site/stylesheets/`.
- Preview pages link `../../site/stylesheets/<tool>/<file>`.
- Icons note: `` `${family.name} is licensed: site/stylesheets/icons/
  ships in dist/ when you build; don't publish it.` `` (one line in
  the output; wrap the source to 80 columns).

- [ ] **Step 1:** Update tests first: core (`projectDirs` on
  `file:///tmp/buggy/` → `stylesheetsDir` ends `buggy/site/stylesheets/`,
  `siteDir` ends `buggy/site/`, `distDir` ends `buggy/dist/`); each tool
  test's expected output path; pipeline tests' `changed` paths and
  `system.css` location; color/typography preview-link expectations.
- [ ] **Step 2:** Run `npm test` → those tests FAIL on paths.
- [ ] **Step 3:** Implement per Interfaces. Search for any remaining
  `distDir` use and confirm it means deploy (none should remain in
  tools).
- [ ] **Step 4:** `npm test` → PASS. `node cli/bin/design-bench.ts build
  examples/corpo` (still named build until Task 2) writes
  `examples/corpo/site/stylesheets/system.css`; `git status` shows no
  generated files.
- [ ] **Step 5: Commit** "Write tool output into site/stylesheets".

---

### Task 2: scaffold and the new build

**Files:**
- Create: `cli/src/commands/scaffold.ts` (today's `build.ts`, renamed),
  `cli/tests/build.test.ts`
- Modify: `cli/src/commands/build.ts` (new behaviour),
  `cli/bin/design-bench.ts` (commands list and usage:
  `init | scaffold | build | dev | samples | fetch`),
  `cli/src/commands/init.ts` (scripts, .gitignore lines),
  `cli/templates/site.html` (link `stylesheets/system.css`),
  `cli/tests/init.test.ts`, `README.md`.

**Interfaces:**
- Consumes: Task 1 `ProjectDirs`, `runBuild`, `writeSystemCss`.
- Produces: `scaffold(args: string[]): Promise<number>` (exactly
  today's build, messages saying "scaffolded" where they said "built");
  `build(args: string[]): Promise<number>`: runs scaffold; if it
  returns non-zero, prints `build stopped: scaffold failed; dist/ not
  changed` and returns 1; else removes `dist/`, copies `site/` to
  `dist/` (contents at root), prints `copied site/ to dist/`, returns 0.
  `build` without a `site/` folder returns 1 with `no site/ folder to
  build`.

- [ ] **Step 1: Failing tests** in `cli/tests/build.test.ts` (temp copy
  of `examples/corpo` plus its `site/`):
  - `build` → exit 0; `dist/index.html` equals `site/index.html`;
    `dist/stylesheets/system.css` exists; `dist/` has no `.preview`
    or `config` entry.
  - a file deleted from `site/` after one build is absent from `dist/`
    after the next.
  - broken `config/typography.yaml` → exit 1; a marker file put in
    `dist/` beforehand is still there; message matches
    `/scaffold failed; dist\/ not changed/`.
  - no `site/` → exit 1, `/no site\/ folder/`.
  - init test: scripts deep-equal the three in Global Constraints;
    `.gitignore` has all three lines; `site/index.html` matches
    `/href="stylesheets\/system\.css"/` and not `/\/dist\//`.
- [ ] **Step 2:** Run `node --test cli/tests/` → FAIL.
- [ ] **Step 3:** Implement; README: `scaffold`, `build`, `dev`, the
  `site/` layout, `dist/` as deploy output, what is git-ignored.
- [ ] **Step 4:** Tests PASS; `npm test` green.
- [ ] **Step 5: Commit** "Split build into scaffold and a deploy build".

---

### Task 3: dev server, system page and repo pages follow

**Files:**
- Modify: `cli/src/vite-plugin.ts`, `cli/src/system.ts`,
  `cli/system/main.js`, `cli/src/commands/dev.ts`,
  `cli/src/commands/bench.ts`, `cli/tests/dev.test.ts`,
  `cli/tests/system-page.test.ts`, `examples/corpo/site/index.html`,
  the comparison pages (`borders`, `elevation`, `icons`, `imagery`,
  `motion`, `radius`, `spacing` `index.html`, `motion/explore.html`).

**Interfaces:**
- Consumes: Task 1 paths.
- Produces: generated CSS served as plain files at
  `/site/stylesheets/<path>` (the old `/dist/` handler, moved; `?v=`
  stamp still applies to `system.css`); `systemHtml` links
  `/site/stylesheets/<tool>/<file>`; `main.js` fetches
  `/site/stylesheets/color/…` and the sprite at
  `/site/stylesheets/icons/icons.svg`; `css-update` paths are
  `/site/stylesheets/…`; watch ignores `dist/**`, `.preview/**`,
  `site/stylesheets/**`. Comparison pages load
  `../examples/<n>/site/stylesheets/<tool>/…`; bench serves
  `examples/*/site/stylesheets/**` as plain files.
  `/dist/` is no longer served by dev. The `/site/` hint page text says
  to link `stylesheets/system.css`.
- Old-project warning (Review Focus 3): at start, if
  `site/index.html` contains `/dist/system.css`, print once:
  `site/index.html links /dist/system.css; the stylesheets now live in
  site/stylesheets/, so link stylesheets/system.css`.

- [ ] **Step 1: Failing tests** (dev.test.ts, system-page.test.ts):
  - `GET /site/stylesheets/system.css` → 200, `text/css`, even via
    `fetch()`.
  - `systemHtml` links all start `/site/stylesheets/`.
  - a config save sends `css-update` for
    `/site/stylesheets/spacing/tokens.css`.
  - after the startup scaffold and one config save, no further rebuild
    happens within 1 s (count rebuild log lines).
  - a project whose `site/index.html` links `/dist/system.css` gets the
    warning line once in the printed output.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement per Interfaces; rewire
  `examples/corpo/site/index.html` to relative `stylesheets/…` paths;
  rewrite comparison-page paths.
- [ ] **Step 4:** `npm test` green. Grep
  `git grep -n "/dist/" -- '*.html' '*.js' 'cli/src'` returns nothing
  except documentation of the deploy folder. `npm run dev` at the root:
  each comparison page has no failed requests (controller checks in a
  browser).
- [ ] **Step 5: Commit** "Serve generated stylesheets from site/".
