# Icons

Choosing a project's icon family, the way typography chooses a face.
What each choice means and why the rest is decided for you:
`icons_decisions.md`. Context from the elevation work: `HANDOFF.md`.

## Project files

`template.yaml` shows every setting in use, with comments on what
each does and which are required. It is `config/icons.yaml`;
`npx design-bench init` writes it.

One `config/icons.yaml` file per project:

    family: phosphor      # required: there is no default
    domain: [leaf, paw-print, bird, tree, bug, sun, trophy, sparkle]

`domain` lists the project's own nouns in the family's names; a long
list can wrap onto more lines. Everything else is worked out: the style
from `lines:` in `config/borders.yaml`, the sizes from the
text and from sizing's `--control-height`.

## Build and test

    npm install               # once
    npm run build             # every example project
    npm run build -- corpo    # one example project
    npm test

The build stops, naming them, when the family lacks an interface icon
or a domain icon (with its line). It warns when the family can't
follow the lines, and when the family is licensed (don't publish that
`dist`) or CC BY (credit it). Run `npm install` once for the `yaml`
parser; Node runs the TypeScript directly. Families' files come from
the same places as the bench's, below.

`site/stylesheets/icons/` in each project holds:

- `icons.svg`: a sprite with one `<symbol>` per icon, its box trimmed
  to the drawing. Interface icons keep the system's names (`search`,
  `close`), so markup survives a change of family; domain icons use
  the family's.
- `icons.css`: Every Layout's Icon. Load it with the other tools' CSS.
- `tokens.css`: `--icon-standalone`, which follows sizing's
  `--control-height`. Load it with the sizing tokens, in any order.

Next to text:

    <span class="with-icon">
      <svg class="icon" aria-hidden="true">
        <use href="icons.svg#search"></use></svg>Search</span>

On its own, with a label for screen readers on the button:

    <button aria-label="Search">
      <svg class="icon standalone" aria-hidden="true">
        <use href="icons.svg#search"></use></svg></button>

Add `directional` to arrows and chevrons so they flip in right-to-left
text.

## Test bench

`index.html` shows candidate icon families with Corpo's and
Playground's real colour, type, spacing, sizing, radius and line
tokens. Compare every family on one screen, or open one to see all its
styles, its sizes, and a page of each project drawn with it.

From the repo root, `npm run dev` builds every example and serves the
page, rebuilding when an example's config changes:

    npm run dev
    # http://localhost:5173/icons/?project=playground

`npm run system -- <name>` shows one example's whole system instead.

The bench reads `bench/icons.json`. Build it with:

    npm run bench

That prints how many of the 32 concepts each family and style covers,
and which are missing.

- Open families come from the `@iconify-json` packages, downloaded
  once into `~/.cache/design-bench/icons/` from jsDelivr.
- Font Awesome Pro and your Streamline download are read from the NAS.
  Set `FA_PRO_DIR` (the `svgs` folder) or `STREAMLINE_DIR` (the folder
  of zips) if they move. Without them, those families are skipped.
- `bench/icons.json` then holds licensed icons: keep it local.

## Families

Concepts are of two kinds. Interface icons are the verbs and places
every app shares (search, close, settings): a family missing one is
out. Domain icons are the nouns of one project's subject (a bird, a
portfolio), used as category chips, list-row types, pins and badges;
each project has its own list, and the bench counts them separately.

`src/families.ts` lists the concepts and, for each family: its styles,
a first read of its three traits (corners, fill, detail), its own name
for each concept, and which style goes with each `lines:` choice from
`../borders`. A family is one design; Font Awesome and Streamline each
sell several.
