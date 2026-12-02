# Typography Walkthrough: Financial PM App

A record of each decision, the reason behind it, and what it teaches the
method. Decisions are the user's; method lessons are observations.

## Step 0: The app

- Users: brokers at a financial firm.
- Purpose: manage development of new financial instruments going to market.
- Usage: intermittent through the day; morning status check.
- Primary screen: a dense table a team skims. Each row is an instrument
  and its status.
- Constraint: Inter is mandated.
- Environment: macOS, Windows, Linux. No old browser support needed.
- Character: skipped up front. Derived afterward from the taste
  choices (Claude's reading, confirmed by the user): restrained, plain,
  and direct. Hierarchy from size and space, not weight; nothing
  shouts; nothing hidden; the font's own defaults; polish in details.

## Decision 1: Typeface selection

| Item | Decision | Reason |
|---|---|---|
| Primary face | Inter (mandated) | Mandate |
| Monospace | Space Mono | Low-stakes role; picked independently |
| Variable vs static | Variable (Inter) | Keeps weights open; see below |
| Fallback stack | Modern Font Stacks Neo-Grotesque, adjusted (below) | — |
| Fallback matching | Tune with Font Style Matcher | Avoid text jump on load |
| Mono fallback | Modern Font Stacks Monospace Code | — |
| Delivery | Self-hosted | — |
| Italic | Load Inter's variable italic file | — |
| Language coverage | Latin only | — |

Variable vs static reasons: weights are undecided and variable keeps
them open; no old browsers to support; fewer bytes isn't a priority.

Fallback stack (Modern Font Stacks Neo-Grotesque, Arial Nova dropped,
adjusted names; faces in `dist/corpo/fonts.css`):

```css
font-family: Inter, 'Inter Fallback Roboto',
  'Inter Fallback Helvetica Neue', 'Inter Fallback Nimbus Sans',
  'Inter Fallback Arial', sans-serif;
```

Space Mono fallback (Modern Font Stacks Monospace Code):

```css
font-family: 'Space Mono', ui-monospace, 'Cascadia Code',
  'Source Code Pro', Menlo, Consolas, 'DejaVu Sans Mono', monospace;
```

Source consulted for both fallback stacks: Modern Font Stacks,
https://modernfontstacks.com/

## Decision 2: Type scale

| Item | Decision | Reason |
|---|---|---|
| Base size | 16px (1rem) | — |
| Ratio | Minor third, 1.2 | — |
| Steps | 2 below, 7 above (11.11px to 57.33px) | Display L, M need +6, +7 |
| Rounding | Exact calculated sizes | CSS variables hold the fractions |
| Responsive | Fluid, Utopia method (see below) | — |

Fluid scale (Utopia): 360px viewport at 16px base, ratio 1.125;
1240px viewport at 16px base, ratio 1.2. Sizes interpolate between
the two with `clamp()`. The exact sizes above are the 1240px end.

| Step | At 360px | At 1240px |
|---|---|---|
| -2 | 12.64px | 11.11px |
| -1 | 14.22px | 13.33px |
| 0 | 16.00px | 16.00px |
| +1 | 18.00px | 19.20px |
| +2 | 20.25px | 23.04px |
| +3 | 22.78px | 27.65px |
| +4 | 25.63px | 33.18px |
| +5 | 28.83px | 39.81px |
| +6 | 32.44px | 47.78px |
| +7 | 36.49px | 57.33px |

Source: https://utopia.fyi/type/calculator/?c=360,16,1.125,1240,16,1.2,7,2,

## Decision 3: Font weights

| Item | Decision | Reason |
|---|---|---|
| Body | 400 | Convention |
| Weight set | 3 weights: 400, 500, 700 | Styles use 400, 500; 700 is bold |

Rule (reusable): a system has 2 to 4 weights. Defaults by count:

- 2: 400, 700
- 3: 400, 500, 700
- 4: 400, 500, 700, 900

Space Mono has only 400 and 700, so monospace text is limited to those.

Jobs for each weight: assigned in decision 7. 400 is Display,
Headline, Body; 500 is Title, Label.

Revised twice: chose 4 weights (400, 500, 700, 900); rescinded 700 and
900 after assigning styles; restored 700 for bold emphasis (decision
9). The final set matches the rule's 3-weight default.

## Decision 4: Line height

| Item | Decision | Reason |
|---|---|---|
| Body | 1.5, unitless, same on all screens | Default |
| Structure | By family (decision 7); no step default | — |

History: first a hybrid (step default `calc(1em + 0.5rem)`, roles
override), then family values replaced it for all styles, then the
step default was removed.

## Decision 5: Letter spacing

| Item | Decision | Reason |
|---|---|---|
| Approach | Font alone: optical sizing on, spacing 0 | Designer's intent |

No prior opinion on letter spacing. Chosen after a visual comparison of
font alone, font plus manual tightening, and neither. Decision 9 uses no
all caps, so no uppercase spacing adjustment is needed.

Rule (reusable), proposed by Claude at the user's request, adopted:
use what the font provides; add spacing only if a visual check needs it.

1. Optical size axis: use it.
2. No axis but Display/Text families: switch to Display above a
   chosen size step.
3. No optical sizes but designer guidance: follow it.
4. None: letter spacing 0, compare the largest steps by eye; if loose,
   tighten large steps with a formula.

How to check for optical sizing: specimen page (look for `opsz`),
Wakamai Fondue, Firefox DevTools Fonts panel, or
`fonttools ttx -t fvar`.

## Decision 6: Text color and contrast

Colors come from the design system's palette (out of scope here).
Typography references tokens, never hex values, so dark mode and
palette changes carry over.

| Use | Token | Light (corpo) | Dark (corpo) |
|---|---|---|---|
| Body text | `--text` | neutral-90 | neutral-10 |
| Lighter text | `--text-muted` | neutral-60 | neutral-40 |
| Disabled text | `--text-disabled` | neutral-35 | neutral-65 |
| Link | `--link` | denim-60 | denim-40 |
| Link hover | `--link-hover` | denim-65 | denim-35 |
| Error text | `--error-text` | red-60 | red-40 |
| Warning text | `--warning-text` | amber-60 | amber-40 |
| Success text | `--success-text` | green-60 | green-40 |
| Info text | `--info-text` | blue-60 | blue-40 |

Source: /home/tcase/Sites/sandbox/design/color_palettes (dist/corpo/
tokens.css and semantic.css). Tokens use light-dark(), so themes are
automatic. Link and disabled tokens were not yet committed when
recorded. `--text-disabled` is deliberately below AA (allowed for
disabled controls). Status text tokens are for status meaning only.
Palette note: link vs body text is about 2.5:1, below the 3:1 WCAG
wants when color alone marks a link.

Both themes exist. Per the palette system, both tokens reach WCAG AA
(4.5:1) on the page background and both card surfaces, in both modes.

Style defaults: `--text-muted` for Label M and Label S. All other
styles use `--text`. (Body S was muted, then changed to `--text`
after the table-cell concern was raised.)

## Decision 7: Semantic roles

Method scope: the method defines the role set (a default list that each
project adds to, removes from, or splits). The values assigned below
are this app's, not method defaults.

Role vocabulary: ~/Downloads/typography_semantic_roles.md. Five
families (Display, Headline, Title, Body, Label), each in L, M, S.
Maximum is 15 styles; Default is 9.

This project uses Maximum: all 15 styles.

Monospace and numeric text: not roles. Addressed separately (how and
where still open).

| Style | Step | Weight | Line height | Reason |
|---|---|---|---|---|
| Display L | +7 | 400 | 1.1 | — |
| Display M | +6 | 400 | 1.1 | — |
| Display S | +5 | 400 | 1.1 | — |
| Headline L | +4 | 400 | 1.2 | — |
| Headline M | +3 | 400 | 1.2 | — |
| Headline S | +2 | 400 | 1.2 | — |
| Title L | +2 | 500 | 1.3 | — |
| Title M | +1 | 500 | 1.3 | — |
| Title S | 0 | 500 | 1.3 | — |
| Body L | +1 | 400 | 1.5 | — |
| Body M | 0 | 400 | 1.5 | — |
| Body S | -1 | 400 | 1.5 | — |
| Label L | 0 | 500 | 1.4 | — |
| Label M | -1 | 500 | 1.4 | — |
| Label S | -2 | 500 | 1.4 | — |

Line height by family (revised, replaces the step defaults for styles):

| Family | Line height | Rationale |
|---|---|---|
| Display | 1.1 | Tight, impactful typography |
| Headline | 1.2 | Compact headings, comfortable multiline wrapping |
| Title | 1.3 | Balanced component and content titles |
| Body | 1.5 | Comfortable reading |
| Label | 1.4 | Compact but readable interface text |

Superseded: the doc's nine-role list (with display and page headings
split), and display at step +5, which predates the new vocabulary.

## Decision 8: Alignment and text layout

| Item | Decision | Reason |
|---|---|---|
| Max paragraph width | 65ch | — |
| Default alignment | Left | Convention |
| Numeric table columns | Right-aligned | — |
| Heading wrapping | Balanced: Display, Headline, Title | — |
| Body wrapping | `text-wrap: pretty` | — |
| Hyphenation | CSS default (`hyphens: manual`) | — |
| Text that doesn't fit | Wrap | — |
| Line clamping | Allowed, not the default | — |
| Long unbroken strings | `overflow-wrap: anywhere` | — |

## Decision 9: Capitalization and text treatment

| Item | Decision | Reason |
|---|---|---|
| Bold emphasis (`<strong>`) | 700 | — |
| Links in running text | Underlined | — |
| Links outside running text | Underlined | — |
| Case | Sentence case | — |
| All caps | None | — |
| Italics | Content only (user content, articles); no style uses it | — |
| Acronyms | Normal capitals | — |

## Decision 10: Numerals and OpenType features

| Item | Decision | Reason |
|---|---|---|
| Tabular figures (`tnum`) | Everywhere | — |
| Disambiguation (`zero`, `ss02`) | Neither | — |
| Space Mono usage | `<code>`, `<pre>`, `<kbd>` | — |
| Space Mono size | Match Inter's x-height (`font-size-adjust`) | — |
| Other features | Font defaults (`calt` on; `dlig`, `frac`, cv/ss off) | — |

## Decision 11: Responsive typography and accessibility

| Item | Decision | Reason |
|---|---|---|
| Screen sizes | Fluid scale (decision 2) | — |
| Zoom and user font size | Followed, because sizes are in rem | — |
| Minimum text size | 11.11px (Label S, desktop end) | — |
| Localization | None; English only | — |
| WCAG level | AA | — |

## Decision 12: Typography tokens and implementation

| Item | Decision | Reason |
|---|---|---|
| Token layers | Two: primitives and semantic styles | — |
| Style storage | One token per property | — |
| `font-display` | `swap` | — |
| Preload | Inter upright only | — |
| Fallback adjustments | `@font-face` overrides | — |
| Token files | `dist/corpo/tokens.css`, `dist/corpo/semantic.css` | — |
| Element rules | `dist/corpo/base.css`, as code | — |
| Font loading | `dist/corpo/fonts.css` (fallback faces so far) | — |
| CSS reset | Out of scope: wider design system | Mostly layout, not type |

Components use semantic styles only, never primitives. Each style has
size, weight, and line-height tokens.

Primitive names: `--font-<property>-<n>`.

- Families: `--font-neo-grotesque` (Inter stack), `--font-monospace`
  (Space Mono stack).
- Sizes: `--font-size-000` (-2), `--font-size-00` (-1), `--font-size-0`
  to `--font-size-7` (0 to +7).
- Weights: `--font-weight-4` (400), `--font-weight-5` (500),
  `--font-weight-7` (700).
- Line heights: `--font-lineheight-0` (1.1), `-1` (1.2), `-2` (1.3),
  `-3` (1.4), `-4` (1.5).

Semantic names (proposed by Claude at the user's request, adopted):
`--<family>-<size>-<property>`, e.g. `--title-m-size`,
`--title-m-weight`, `--title-m-lineheight`. No `--font-` prefix, to
match the palette (prefixed = raw value, plain = purpose).

Token count: 20 primitives (2 families, 10 size steps, 3 weights,
5 line heights) and 45 semantic tokens (15 styles x 3 properties).
Family is Inter for every style, so it isn't repeated per style.

## Method lessons

1. Step 0 needs: users, usage pattern, primary screen, environment
   (OS and browsers), and constraints.
2. Decision 1 has two modes: choosing a typeface, or configuring a
   mandated one. Ask "is the typeface fixed?" first.
3. Effort should match stakes. The primary face shapes the system; a
   narrow secondary face can be chosen quickly.
4. Examples anchor. A method or tool should offer criteria, not
   candidates.
5. Decisions aren't strictly sequential (variable vs static depends on
   weights). When a decision depends on a later one, pick the option
   that keeps the later one open.
6. Decisions can come with instruments: fallback work splits into
   finding candidates (Modern Font Stacks,
   https://modernfontstacks.com/) and tuning them (Font Style
   Matcher, https://meowni.ca/font-style-matcher/).
7. The user decides; the facilitator lays out criteria and asks one
   question at a time.
8. Some decisions are conventions (body weight 400). Treat them as
   defaults and ask only whether there is a reason to change them.
9. Line height depends on paragraph width (decision 8), so the
   width was decided first. The 12-item order is not the working
   order.
10. Decisions can become rules with defaults. The weight decision
    became "2 to 4 weights, with a default set for each count";
    a project only picks the count. This is the shape a method or
    tool needs.
11. Show the extremes (1 weight, 9 weights) to establish the range,
    then narrow it down.
12. Earlier decisions can fully determine later ones: body at 16px
    and 1.5 fixed the line-height formula's gap at 0.5rem.
13. Some settings have no opinion behind them. Fallback: follow the
    typeface designer's intent, and use a visual comparison to check
    whether an opinion appears.
14. Decision 5 depends on decision 1: what the font offers (optical
    size axis, size-specific families) decides which spacing options
    exist. The method must check the font's capabilities first.
15. Roles are method-level; role values are project-level. The method
    supplies a default role set and asks what each product adds,
    removes, or splits. Assigning values is an exercise, not a default.
16. Choosing values in the abstract can overshoot. The weight set was
    cut from four to two once styles were assigned. Decide the set
    after the roles use it, or revisit it then.
17. Check what the font contains before choosing a treatment. Inter
    has no small caps (no `smcp` or `c2sc`), which ruled out true
    small caps for acronyms.
18. Decisions split into what carries over between projects and
    what is re-decided. Carries over: role vocabulary, token layers
    and naming, base-rule structure, the method rules (weight count,
    letter-spacing sequence, check the font), and convention or
    accessibility choices (left alignment, sentence case, underlined
    links, wrap over truncate, palette text tokens). Re-decided with
    the typeface: weights, letter spacing, fallback stack, mono
    size adjust, OpenType features. Re-decided with the audience:
    body and minimum size, line height, paragraph width, numerals,
    monospace need, and character.
19. The typography system has a boundary, like the palette. A CSS
    reset belongs to the wider design system. Typography should
    check each candidate reset for typographic opinions that
    conflict with its own (link color, line heights, text-size-
    adjust, `font: inherit`), and should not depend on a reset.
20. When an answer follows from earlier decisions, record it and
    don't ask. Adjusting fallbacks with `@font-face` overrides already
    required the stack to use the adjusted names.
21. Character words up front are vague: they don't map to settings
    and can't be checked. In this run, character was skipped, every
    decision was made without it, and it was then derived from the
    taste choices (restrained, plain, direct). Deriving it afterward
    works; other options are dropping it or using concrete dials.

Inter variable, checked with fontTools: axes `opsz` 14-32 and `wght`
100-900. Features: aalt, calt, case, ccmp, cv01-cv14, dlig, dnom,
frac, locl, numr, ordn, pnum, salt, sinf, ss01-ss08, subs, sups, tnum,
zero.

Implementation calls by Claude in base.css (not user decisions):
style classes named `.display-l` to `.label-s`; mono `font-size-adjust`
0.546, measured from Inter's x-height. Still open: `@font-face` rules
for Inter and Space Mono (font file paths) and which HTML elements
map to which styles.

Fallback override values, calculated by Claude at the user's request
(Capsize method: weighted average character width plus hhea metrics;
Inter 4 measured from InterVariable.woff2, fallbacks from
@capsizecss/metrics 4.5.0, Nimbus Sans measured locally):

| Fallback | size-adjust | ascent | descent | line-gap |
|---|---|---|---|---|
| Roboto | 107.35% | 90.24% | 22.47% | 0% |
| Helvetica Neue | 106.12% | 91.29% | 22.73% | 0% |
| Nimbus Sans | 107.07% | 90.48% | 22.53% | 0% |
| Arial | 107.12% | 90.44% | 22.52% | 0% |
| Arial Nova | no metrics; dropped from the stack | | | |

The stack names the adjusted faces (follows from adjusting with
`@font-face` overrides). Checked in Chrome through the real chain,
which picked Roboto here: one line 534.3px adjusted, 527.8px in
Inter (1.2% off), 498.9px plain sans-serif (5.5% off). Earlier check
with Nimbus Sans: a test paragraph set on one line
was 1436.5px in Inter, 1446.7px in adjusted Nimbus Sans (0.7% off),
and 1351.6px unadjusted (5.9% off).
