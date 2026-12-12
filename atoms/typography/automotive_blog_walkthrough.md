# Typography Walkthrough: Automotive Blog

Third run of the typography method. Every rule from the earlier runs
(pm_app_walkthrough.md, eco_critter_walkthrough.md) is applied as a
default; only the remaining project decisions are asked.

## Project decisions

| # | Decision | Answer |
|---|---|---|
| 1 | Face or faces | Roboto Slab, Open Sans |
| 2 | Monospace needed | No |
| 3 | Fallback category per face | Roboto Slab: Slab Serif; Open Sans: Neo-Grotesque |
| 4 | Base size | 18px (1.125rem) |
| 5 | Ratio | 1.333 |
| 6 | Steps below and above | 2 below, 5 above (10.13px to 75.76px) |
| 7 | Mobile base and ratio | 16px, 1.25 (fluid 360px to 1240px) |
| 8 | Role tier | Minimum: Headline L, M; Body M, S; Label M |
| 9 | Face per family | Headline: Roboto Slab; Body, Label: Open Sans |
| 10 | Step per style | Headline L +5, Headline M +2, Body M 0, Body S -1, Label M -1 |
| 11 | Weight per style | Headline L 800, Headline M 700, Body M and S 400 (rule), Label M 400 |
| 12 | Caption and quote variants | Not needed: italics in content only (default) |
| 13 | Minimum size acceptable | Yes: 13.5px desktop, 12.8px phone (step -1) |

## Scale

| Step | At 360px | At 1240px |
|---|---|---|
| -2 | 10.24px | 10.13px |
| -1 | 12.80px | 13.50px |
| 0 | 16.00px | 18.00px |
| +1 | 20.00px | 23.99px |
| +2 | 25.00px | 31.98px |
| +3 | 31.25px | 42.63px |
| +4 | 39.06px | 56.83px |
| +5 | 48.83px | 75.76px |

## Derived from rules

- Weight sets: Roboto Slab 700, 800; Open Sans 400, 700 (700 for
  bold emphasis).
- Open Sans real italic loaded (italics appear in content).

## Font-triggered checks

| Check | Answer |
|---|---|
| Static exception (both faces at two weights) | Static files for both |
| Faked italics, Roboto Slab (no italic) | Blocked (`font-synthesis: none`) |
| Letter spacing, no optical sizing | 0 (new default) |

Rule change: letter-spacing rule step 4 now defaults to 0 with no
visual check. Tightening large steps becomes an override, decided
after testing.

## Font facts

- Roboto Slab: variable, weight 100-900. No italic. No optical size.
- Open Sans: variable, weight 300-800, width 75-100. Has an italic.
  No optical size.

## Method lessons

1. The 13-decision list missed three items that only come up with
   certain fonts: the static exception (both faces use two weights),
   faking italics for a face with no italic (Roboto Slab), and
   letter spacing when no face has optical sizing (rule steps 2-4,
   ending in a visual check). The list must include the conditional
   checks triggered by font facts.
2. Run total: 13 project decisions plus 2 font-triggered checks
   (static, faked italics). Letter spacing was asked once and then
   turned into a default, removing it from future runs.
