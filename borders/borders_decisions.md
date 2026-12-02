# Border Decisions for a Design System

What you need to understand to choose a project's borders. Is it a
real decision, what you decide, what is decided for you, and how to
pick. Try the choices on the sample projects in `index.html`.

## Is border width a real decision?

**Yes, but a smaller one than radius.** Colour already decides what
colour lines are (`--border`, `--border-strong`), so borders is about
how thick lines are and when to draw one.

**Most systems use 1px and vary it only by state.** Atlassian, IBM
Carbon, GitHub Primer, Radix and Material all draw outlines at 1px and
use 2px for selected or focused things. Fluent and Primer add 3 or 4px
steps for rare emphasis. So for most projects, the answer is "1px",
and nothing needs deciding.

**The exception is the chunky style.** Thick outlines (2 to 3px, often
dark) are a strong style signal: cartoons and comics, stickers,
children's apps (Duolingo's 2px outlines), and neo-brutalist sites
(3px black lines). That is a real project decision, and it's the one
this tool asks for.

**Unlike radius, this is convention, not research.** There's no study
like the round-vs-angular ones. The reason it works is line weight
consistency: borders, icon strokes and text weight should look drawn
with the same pen. Thin lines next to heavy type and chunky icons look
unfinished; thick lines next to light type look clumsy.

**It also has jobs beyond style:**

- **Finding controls.** The edge of a text field or button must reach
  3:1 contrast if nothing else shows where it is (WCAG 1.4.11).
  `--border-strong` already does this, at any width.
- **Noise.** Every line adds visual noise. A table with 40 rows draws
  40 lines; at 2px that becomes a heavy grid. Dense screens need thin
  lines.
- **Focus.** Keyboard users need a clear focus ring (WCAG 2.4.7, and
  2.4.13 asks for at least 2px).

## 1. Lines: how heavy are outlines?

**Question:** How thick are the outlines around cards, buttons and
fields?

**Choices:**

| Choice | Outline | Selected | Feel | Examples |
|--------|---------|----------|------|----------|
| thin | 1px | 2px | Clean, quiet, precise | Almost every system |
| bold | 2px | 3px | Chunky, friendly, drawn | Kids' and learning apps |
| heavy | 3px | 4px | Loud, graphic, poster-like | Neo-brutalist sites |

**Thin is the default.** Leave `lines:` out unless the project clearly
wants the chunky look.

**How to pick:**

1. Is the screen packed with data, tables or lists? Thin. Thick lines
   turn dense screens into heavy grids.
2. Is the type heavy (700 or more for headings) and are the icons
   chunky or filled? Bold. The lines should match the pen.
3. Is the brand loud and graphic on purpose, with flat colour and
   hard shadows? Heavy.
4. Otherwise, thin.

**Why it matters:** lines that don't match the type and icons make a
design look like parts from different kits.

**Sample projects:** Corpo (data tables, 400-weight Inter) is thin.
Playground (700-weight Bricolage headings, kids) is bold.

## Decided for you

### Roles: does every line get the same width?

**Answer: no. Lines have four roles, worked out from `lines:`.**

| Role | Used for | thin | bold | heavy |
|------|----------|------|------|-------|
| outline | Cards, buttons, fields, alerts | 1px | 2px | 3px |
| emphasis | Selected, current, checkbox and radio edges | 2px | 3px | 4px |
| divider | Between rows, list items, table cells, sections | 1px | 1px | 1px |
| focus | Focus ring (`outline`) | 2px | 2px | 2px |

**Dividers stay 1px** in every project. Lines inside a group should be
quieter than the group's outline, and dividers repeat many times.

**Checkboxes and radios use the emphasis width.** At their small size
a 1px edge looks faint.

**Focus rings are 2px with a 2px gap**, whatever the line weight, so
they meet WCAG 2.4.13 and never look like a selected border.

### Size: do borders grow with the screen or with density?

**Answer: no. Borders are fixed px.** Browsers snap border widths to
whole device pixels, so a width that grows smoothly would jump and
blur instead. A compact section keeps the same lines.

### Hairlines: what about 0.5px lines on sharp screens?

**Answer: not used.** They look refined on a phone and vanish on a
standard office monitor, and a control edge that vanishes fails WCAG
1.4.11.

### Selection: does a thicker border move things?

**Answer: it must not.** When a card or answer is selected, its border
goes from the outline to the emphasis width. Draw the extra width
inside (an inset `box-shadow`) or keep the width and change only the
colour, so the content doesn't jump.

### Nesting: does the border count in the gap?

**Answer: yes.** When something rounded sits inside a bordered card,
its corner is the card's radius minus the card's border width and the
gap (see `../radius`). `border-radius` sets the outer edge, so a 2 or
3px border is part of the space between the two curves.

### Colour

**Answer: colour decides it.** Decorative lines and dividers use
`--border`. Edges that show where a control is use `--border-strong`
(3:1). Roles use `--<role>-border`. Selected things use `--primary`.
Focus rings use `--focus`, which reaches 3:1 on every surface in both
modes (`--primary` doesn't always: Playground's is 2.97:1 on white).

## Not decided here

**Lines, fills or shadows?** A card can be separated from the page by
an outline, by a tinted fill, or by a shadow. That's a real feel
choice (Corpo suits outlines; Playground could use any), but it is the
elevation tool's decision (`../elevation`). The bench has a switch so
you can see it.

**Dashed and dotted lines** belong to the one component that needs
them, such as a dashed drop zone.

## Who owns which lines

| Line | Owner |
|------|-------|
| Width of outlines, dividers, emphasis and focus rings | borders |
| Colour of every line | `../color_palettes` |
| How round corners are | `../radius` |
| Shadows, and whether cards use lines or shadows | `../elevation` |
| Icon stroke width: the outline width at a 16px icon | `../icons` |
| Edge line inside images, avatars and logos | `../imagery` |
