# Typography Walkthrough: Eco-Critter Chronicles

Second run of the typography method. Decisions are the user's; method
lessons are observations. Compare with pm_app_walkthrough.md.

## Step 0: The app

- Product: gamified micro-biology and environmental exploration web app.
- Users: kids, ages 7 to 11.
- Core loop: kids build and maintain a virtual backyard eco-sanctuary
  by completing real-world exploration tasks, logging observations,
  and playing food-web mini-games. "Screen time into green time."
- Usage pattern: open.
- Primary screen: unknown.
- Devices: phone, tablet, desktop.
- Operating systems: macOS, Windows, iOS, Android.
- Browsers: current only; no older browser support.
- Constraints: none. No required typeface, no brand guidelines.
- Color: supplied separately; out of scope for typography.

## Decision 1: Typeface selection

| Item | Decision | Reason |
|---|---|---|
| Display face | Bricolage Grotesque (display headings) | — |
| Body face | Inter | — |
| Monospace | None; the app doesn't need one | — |
| Variable vs static | Variable, both faces | Rule below |
| Fallback matching | Adjusted to match, both faces | Rule below |
| Delivery | Self-hosted | Rule below |
| Language coverage | Latin | Rule below |
| Italic | Load Inter's real italic file | Rule in decision 9 |

Rule (reusable): default to variable. Consider static only when a face
is used at one or two weights and download size matters. Weights
aren't decided yet, so the exception can't apply; both stay variable.

Rule (reusable): always adjust fallbacks to match the web font, and
delegate the calculation to a coding agent or tool (Capsize method:
measurements, then `size-adjust` and ascent/descent overrides in
`@font-face`, adjusted names in the stack, browser check). Fonts with
no available measurements are dropped or left unadjusted, case by
case. Replaces corpo's "is a jump acceptable?" question.

Rule (reusable): use Modern Font Stacks (https://modernfontstacks.com/)
for fallback candidates; pick the category closest to each face; drop
any font that can't be adjusted.

Inter: Neo-Grotesque (Modern Font Stacks lists Inter in that stack).
Bricolage Grotesque: Rounded Sans.

Which fonts in each stack get dropped (no measurements) is left to the
agent that calculates the adjustments.

Rule (reusable): always self-host fonts.

Rule (reusable): language coverage defaults to Latin.

## Decision 2: Type scale

| Item | Decision | Reason |
|---|---|---|
| Base size | 18px (1.125rem) | — |
| Ratio | 1.5 | — |
| Steps | 1 below, 5 above (12px to 136.69px) | — |
| Rounding | Exact calculated sizes | Rule below |
| Responsive | Fluid, 16px/1.25 to 18px/1.5 | Rule below |

Rule (reusable): always default to exact calculated sizes.

Responsive: mobile uses base 16px, ratio 1.25; the desktop end uses
base 18px, ratio 1.5. Fluid between them (Utopia method).

Rule (reusable), proposed by Claude at the user's request, adopted:
fluid scale ends at 360px (mobile) and 1240px (desktop).

| Step | At 360px | At 1240px |
|---|---|---|
| -1 | 12.80px | 12.00px |
| 0 | 16.00px | 18.00px |
| +1 | 20.00px | 27.00px |
| +2 | 25.00px | 40.50px |
| +3 | 31.25px | 60.75px |
| +4 | 39.06px | 91.13px |
| +5 | 48.83px | 136.69px |

## Decision 3: Font weights

| Item | Decision | Reason |
|---|---|---|
| Body | 400 | Rule below |
| Inter weights | 400, 500, 700 | Styles, plus 700 for bold |
| Bricolage weights | 400, 700 | Derived from styles |

Rule (reusable): body text weight defaults to 400.

Jobs for each weight: assigned in decision 7, because the jobs come
from the roles.

Revised: first chosen by count (Inter 3, Bricolage 2), then derived
from the styles in decision 7, then Inter 700 restored for bold
emphasis (decision 9). Inter has three weights, so it stays variable.
Bricolage uses two, so decision 1's static exception could apply if
download size matters: answered yes, static.

## Decision 4: Line height

| Item | Decision | Reason |
|---|---|---|
| Body | 1.5 | Rule below |
| Structure | Per role family | Rule below |

Rule (reusable): body line height defaults to 1.5 (WCAG AAA
minimum). Reason to raise it: young readers or large x-height faces.

Rule (reusable): line height is set per role family, with these
defaults:

| Family | Line height |
|---|---|
| Display | 1.1 |
| Headline | 1.2 |
| Title | 1.3 |
| Label | 1.4 |
| Body | 1.5 |

## Decision 5: Letter spacing

| Item | Decision | Reason |
|---|---|---|
| Approach | Optical sizing on, spacing 0, both faces | Corpo rule |

Follows from corpo's letter-spacing rule (use what the font provides).
Optical size axes: Inter 14-32, Bricolage Grotesque 12-96.

## Decision 7: Semantic roles

Role vocabulary: ~/Downloads/typography_semantic_roles.md (five
families in L, M, S). New third tier added this run:

| Family | Maximum | Default | Minimum |
|---|---|---|---|
| Display | L, M, S | L, M | — |
| Headline | L, M, S | L, M, S | L, M |
| Title | L, M, S | — | — |
| Body | L, M, S | M, S | M, S |
| Label | L, M, S | M, S | M |
| Total | 15 | 9 | 5 |

Minimum is a smaller starter set; no style is mandatory. Its contents
were proposed by Claude at the user's request and adopted.

This app's tier: Default (9 styles).

| Style | Step | Face | Weight | Line height |
|---|---|---|---|---|
| Display L | +5 | Bricolage | 700 | 1.1 |
| Display M | +4 | Bricolage | 700 | 1.1 |
| Headline L | +3 | Bricolage | 400 | 1.2 |
| Headline M | +2 | Bricolage | 400 | 1.2 |
| Headline S | +1 | Bricolage | 400 | 1.2 |
| Body M | 0 | Inter | 400 | 1.5 |
| Body S | -1 | Inter | 400 | 1.5 |
| Label M | 0 | Inter | 500 | 1.4 |
| Label S | -1 | Inter | 500 | 1.4 |

Line height overrides: none. Every style uses its family default.

## Decision 6: Text color and contrast

Out of scope: color is supplied separately.

## Decision 8: Alignment and text layout

| Item | Decision | Reason |
|---|---|---|
| Max paragraph width | 65ch | Rule below |
| Default alignment | Left | Rule below |
| Numeric table columns | Right-aligned | Rule below |
| Heading wrapping | Balanced: Display, Headline | Rule below |
| Body wrapping | `text-wrap: pretty` | Rule below |
| Hyphenation | CSS default (`hyphens: manual`) | Rule below |
| Text that doesn't fit | Wrap | Rule below |
| Line clamping | Allowed, not the default behavior | Rule below |
| Long unbroken strings | `overflow-wrap: anywhere` | Rule below |

Rule (reusable): maximum paragraph width defaults to 65ch.

Rule (reusable): text is left-aligned by default.

Rule (reusable): numeric table columns are right-aligned by default.

Rule (reusable): Display and Headline use balanced wrapping
(`text-wrap: balance`) by default.

Rule (reusable): Body uses `text-wrap: pretty` by default.

Rule (reusable): hyphenation stays at the CSS default
(`hyphens: manual`).

Rule (reusable): text that doesn't fit wraps by default.

Rule (reusable): line clamping is allowed where a component chooses
it; text shows in full otherwise.

Rule (reusable): long unbroken strings use `overflow-wrap: anywhere`
by default.

## Decision 9: Capitalization and text treatment

| Item | Decision | Reason |
|---|---|---|
| Bold emphasis (`<strong>`) | 700 | — |
| Links | Out of scope; a separate component process | — |
| Case | Sentence case | Rule below |
| All caps | None | Rule below |
| Italics | Content by default; also styles like caption, quote | Rule below |
| Acronyms | Normal capitals | Rule below |

Rule (reusable, added after this run): bold emphasis (`<strong>`) is
700 by default.

Rule (reusable): sentence case by default.

Rule (reusable): no all caps by default.

Rule (reusable): italics appear in content by default. Styles such as
caption and quote may also be italic.

Caption and quote are italic variants of existing styles, not new
roles. Both caption and quote vary Body M (Inter, real italic).
Headline S was considered but uses Bricolage, which has no italic.

Rule (reusable): if a face is used in italics, load its real italic
file when one exists.

Bricolage Grotesque has no italic file: faking is blocked
(`font-synthesis: none`), so its text stays upright.

Rule (reusable): acronyms are set as normal capitals by default.

## Decision 10: Numerals and OpenType features

| Item | Decision | Reason |
|---|---|---|
| Tabular figures (`tnum`) | Nowhere | — |
| Disambiguation (`zero`, `ss02`) | Neither | Rule below |
| Other features | Font defaults | — |

Rule (reusable): no disambiguation features (`zero`, `ss02`) by
default.

Rule (reusable, added after this run): tabular figures
(`font-variant-numeric: tabular-nums`) only in data contexts: tables,
counters, timers, scores, prices. Proportional elsewhere. This run
chose none before the rule existed.

Rule (reusable, added after this run): other OpenType features stay
at the font's defaults.

Monospace: none in this app, so corpo's monospace items don't apply.

Bricolage Grotesque features (fontTools): aalt, case, ccmp, dnom, frac,
lnum, locl, numr, onum, ordn, pnum, sinf, subs, sups, tnum. No
stylistic sets, character variants, slashed zero, or small caps.

## Decision 11: Responsive typography and accessibility

| Item | Decision | Reason |
|---|---|---|
| Screen sizes | Fluid scale (decision 2) | Follows |
| Zoom and user font size | Followed, because sizes are in rem | Follows |
| Minimum text size | 12px (step -1, desktop end) accepted | — |
| Localization | None | Rule below |
| WCAG level | AA | Rule below |

Rule (reusable): no localization by default.

Rule (reusable): WCAG AA by default.

## Decision 12: Typography tokens and implementation

| Item | Decision | Reason |
|---|---|---|
| Token layers | Primitives and semantic styles | Rule below |
| Style storage | One token per property, including face | Rule below |
| Naming | Corpo's scheme | Rule below |
| `font-display` | `swap` | Rule below |
| Preload | Inter upright, Bricolage Grotesque | — |
| Fallback adjustments | `@font-face` overrides | Decision 1 rule |
| File structure | Corpo's structure | Rule below |

Rule (reusable): tokens use two layers, primitives and semantic
styles; components use semantic styles only.

Rule (reusable): each style is stored as one token per property:
size, weight, line height, and family. The family is always included,
even with one face (proposed by Claude, adopted).

Rule (reusable): corpo's naming scheme. Primitives: `--font-size-<n>`
(`00`, `000` below the base), `--font-weight-<n>` (hundreds digit),
`--font-lineheight-<n>`, families named by classification. Semantic:
`--<family>-<size>-<property>`.

Family tokens: `--font-neo-grotesque` (Inter) and `--font-rounded-sans`
(Bricolage Grotesque). Both match the face's Modern Font Stacks
fallback category.

Rule (reusable): `font-display: swap` by default.

Rule (reusable): corpo's file structure. `dist/<project>/tokens.css`
(primitives), `semantic.css` (semantic styles), and `base.css`
(element rules, as code). Files are not generated for this run.

Rule (reusable, added after this run): preload the upright file of
each face used in styles; italics load on demand.

## Method lessons
1. Follow the reference run's sequence exactly; deviating turns the run
   into app design instead of testing the process.
2. Step 0 inputs can be unknown (primary screen here). Decisions that
   depend on them should keep options open rather than guess.
3. Decision 1 can produce two primary faces (display and text). Later
   decisions must then say which face each setting applies to.
4. Character was removed from the method: the user deleted the
   "Recommended order" and "Key distinction" sections from
   12_typography_decisions.md. The process is the 12 decisions only.
5. Weight jobs can't be assigned before the roles exist (decision 7).
   That's a dependency, not a choice; the method shouldn't ask it.
6. With two faces, assigning a face to each role family has to come
   before weights in decision 7, because each face has its own weight
   set. Corpo had no such step.
7. Ordering issue, seen in both runs: the weight set (decision 3) was
   chosen before the roles (decision 7) existed, and had to be
   revisited. The chain runs 7 -> 3 -> 1: roles set the weights, and
   the weights decide whether decision 1's static exception applies.
   The method should choose the weight set after the roles.
8. Overrides (like per-style line heights) can't be justified before
   testing with real screens. The method should set defaults up front
   and only ask about overrides after testing.
9. Links were removed from the typography method. They are a bigger
   decision, handled later as a design-system component. (Corpo's link
   decisions predate this.)
10. Style variants (like italic caption and quote) are a mechanism the
    role vocabulary lacks. Monospace in corpo was handled the same way:
    not a role, but a treatment applied to one.
11. Minimum text size is a check on the scale (decision 2), not a new
    choice: the scale already sets the smallest size. It may belong in
    decision 2, as a test the scale must pass for the audience.
12. An italic variant needs a base style whose face has a real italic
    (or allowed faking). The tool should reject a variant whose base
    face can't render italics.
