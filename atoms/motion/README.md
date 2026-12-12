# Motion

Motion as a design-system decision. What each choice means and why
the rest is decided for you: `motion_decisions.md`. Context from the
elevation work: `HANDOFF.md`.

## Test bench

`index.html` shows Corpo and Playground with every tool's real
tokens, and lets you change only the motion: the project's own
setting or the other one, light or dark, slow motion, and a
simulated reduced-motion setting that applies the tokens' own
reduced block. It has buttons, a menu, a toast, a dialog, tabs that
change the view, a list that staggers in, new cards that push the
others along, drag to reorder and a sticky header that rises on
scroll. From the repo root, `npm run dev` builds every example and serves the
page, rebuilding when an example's config changes:

    npm run dev
    # http://localhost:5173/motion/?project=playground

`npm run system -- <name>` shows one example's whole system instead.

## Explorer

`explore.html` teaches the decisions: duration, easing, amount,
origin, enter vs exit, stagger, interruption and reduced motion, each
on its own, then Corpo and Playground side by side. It has slow
motion and a reduced-motion switch. It is self-contained, so it opens
from disk or from `npm run dev`:

    # http://localhost:5173/motion/explore.html

Section 9 copies the values of the two settings; keep it in step with
`src/motion.ts`.

## Project files

`template.yaml` shows every setting in use, with comments on what
each does and which are required. It is `config/motion.yaml`;
`npx design-bench init` writes it.

One `config/motion.yaml` file per project, with one optional line:

    motion: expressive     # subtle or expressive
                           # leave out for subtle

`npm run build` writes `site/stylesheets/motion/tokens.css` in each example
project (or `npm run build -- corpo` for one). `npm test` runs the tests. Run
`npm install` once for the `yaml` parser; Node runs the TypeScript
directly.

## Tokens

Durations come in three roles. Each role has an entrance, a move and
an exit:

| Role | Used for |
|------|----------|
| fast | Hover, press, small colour changes |
| mid | Menus, popovers, tooltips, toasts |
| slow | Dialogs, sheets, drawers |

- `--duration-<role>`: the entrance; opacity and colour.
- `--duration-<role>-move`: entrance movement (`translate`, `scale`).
  Longer than the entrance when a spring needs time to settle.
- `--duration-<role>-exit`: two thirds of the entrance.

Curves:

| Token | For |
|-------|-----|
| `--ease-enter` | Things arriving; opacity and colour |
| `--ease-exit` | Things leaving |
| `--ease-move` | Things moving while staying on screen |
| `--ease-pop` | Entrance movement only; a spring in expressive |

Amounts: `--motion-distance` (menus, popovers), `--motion-distance-far`
(toasts, dialogs), `--motion-scale` (entrances grow from it),
`--motion-press-scale` (a pressed button) and `--stagger` (delay
between list items).

Fixed on `:root`: they don't grow with the screen. Under
`prefers-reduced-motion` the same tokens become short fades with no
travel, so components need no media query of their own.

## Rules components follow

- An entrance transitions opacity with `--duration-<role>` and
  `--ease-enter`, and `translate`/`scale` with `--duration-<role>-move`
  and `--ease-pop`. Never put `--ease-pop` on opacity: a spring
  overshoots past 1 and the fade flickers.
- An exit is a transition back to the closed state with
  `--duration-<role>-exit` and `--ease-exit`. Exits never spring.
- Hover is `--duration-fast` with `--ease-enter`. A press goes down
  fast; a button's release springs back with `--duration-fast-move`
  and `--ease-pop`.
- Things grow from where they come from: menus and popovers from
  their trigger (`transform-origin`), toasts from their edge, dialogs
  from the centre.
- Anything the user can reverse (hover, press, open and close) uses
  transitions, which turn around mid-way. Keyframe animations are for
  one-way events: spinners, attention pulses.
- Only `translate`, `scale`, `rotate` and `opacity` move. Colour may
  change. Not `box-shadow` on long lists, not size or position.
- Top-layer things (`popover`, `<dialog>`) transition `display` and
  `overlay` with `transition-behavior: allow-discrete`, and enter
  from `@starting-style`. `::backdrop` fades with its dialog.
- List items wait `calc(var(--stagger) * <index>)`. Keep the last
  item landing within about 400ms.
- Elevation's shifts (`--raised-shift`, `--pressed-shift`) move with
  `--duration-fast` and `--ease-enter`, together with the shadow and
  surface. Under reduced motion the component sets `translate: none`
  on them; motion's tokens can't reach elevation's.
- An image fading in as it loads uses `--duration-slow` and
  `--ease-enter`, on opacity only: it is a large surface, and a fast
  fade over a large area reads as a flash. Skip it when the image is
  already loaded (cached). Under reduced motion the tokens shorten it
  to 100ms; it is a fade, so it stays.
- Things moving while staying on screen (a tab's indicator, rows
  making room) use `--duration-mid` and `--ease-move`.
- Dragging: picked up to elevation's floating level at
  `--duration-fast`; follows the pointer with no transition; on drop
  settles with `--duration-mid-move` and `--ease-pop` while the rest
  make room with `--ease-move`.
- A sticky header rises from resting to raised over the first
  `--space-1` of scroll, with `animation-timeline: scroll()` on a
  pseudo-element's opacity. Where scroll timelines aren't supported
  it stays resting.
- View changes use View Transitions: the old view leaves with
  `--duration-mid-exit` and `--ease-exit`; the new one fades in with
  `--duration-mid` and `--ease-enter` and slides from the side it's
  on by `--motion-distance-far` with `--duration-mid-move` and
  `--ease-pop`. Capture only the part that changes. With no
  `startViewTransition`, the view just changes.
