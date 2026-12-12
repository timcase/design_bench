# Radius Decisions for a Design System

What you need to understand to choose a project's corner radius. Is it
a real decision, what you decide, what is decided for you, and how to
pick. Try the choices on the sample projects in `index.html`.

## Is radius a real decision?

**Yes. Every major system makes it a setting.** Radix Themes has one
`radius` setting (none, small, medium, large, full) that changes every
component at once. shadcn/ui has one `--radius` variable and works out
the smaller and larger corners from it. Material 3 has a shape scale
(0, 4, 8, 12, 16, 28px and full). IBM Carbon chose square corners
almost everywhere, on purpose, as part of its look.

**The claim is half right.** Research supports a link between corners
and feeling, but the feeling is *soft or hard*, not *playful or
serious*:

- People prefer curved objects to sharp ones, and sharp angles are
  read faster as a possible threat (Bar & Neta, 2006 and 2007).
- Round shapes are matched with soft, gentle words and angular shapes
  with harsh ones in almost every language tested (the bouba/kiki
  effect: Köhler 1929; Ramachandran & Hubbard 2001).
- Round logos make a brand seem softer and more caring; angular logos
  make it seem tougher and more durable (Jiang et al., 2016).

So radius says:

| Rounder | Squarer |
|---------|---------|
| Soft, friendly, safe, approachable | Precise, firm, technical, formal |

**Playful is mostly something else.** Bright colours, big type, bold
scale and motion make a design playful. Radius makes that feeling
stronger or weaker, but cannot make it alone:

- Square and playful: neo-brutalist sites (sharp corners, thick
  borders, loud colour) are anything but serious.
- Round and serious: Apple's interfaces are round everywhere and read
  as calm and premium, not childish.

**What to take from this:** pick radius to match the feeling the
colour and type already set up. A mismatch (square corners on a soft
pastel kids' app, pill shapes on a dense trading screen) is what looks
wrong.

**It also has jobs beyond feeling.** These matter as much as mood:

- **Fitting together.** Square things sit flush against each other.
  Panels, table cells and split views that touch look broken with
  rounded seams. Rounded corners say "this is a separate object", which
  suits cards with gaps between them.
- **Room.** A big radius eats into the corners. A pill button needs
  more side padding, and a large radius on a small row wastes space.
  Dense screens can't afford it.
- **Meaning.** Some shapes carry information: a circle is a radio
  button or an avatar, a square box is a checkbox. That must not change
  with the project's mood.
- **Press-ability.** Rounded buttons look more like things you press,
  which helps touch and young users.

## 1. Roundness: how round are corners?

**Question:** How round should the project's corners be?

**Choices:**

| Choice | Feel | Examples |
|--------|------|----------|
| none | Precise, technical, severe | IBM Carbon, brutalist sites |
| small | Firm and neat, a little softened | Enterprise and admin tools |
| medium | Neutral, modern | Most SaaS apps, Bootstrap, shadcn/ui |
| large | Soft, friendly | Consumer, wellbeing, learning apps |
| full | Bubbly, casual, touch-first | Material 3 buttons, kids' apps |

What each gives at the default 40px control height:

| Choice | Checkbox, tag | Button, field | Card, dialog |
|--------|---------------|---------------|--------------|
| none | 0 | 0 | 0 |
| small | 3px | 5px | 8px |
| medium | 4px | 8px | 12px |
| large | 7px | 13px | 20px |
| full | pill (checkbox 4px) | pill | 20px |

**Medium is the default.** Leave `roundness:` out unless the project
clearly fits another choice.

**How to pick:** ask these in order.

1. Do panels, tables and tools sit edge to edge, packed with data?
   None or small. Rounding seams and corners works against them.
2. Should the product feel soft, safe or friendly (children, health,
   everyday consumers)? Large or full.
3. Otherwise, medium.

Then check it against the colour and type. Calm neutral colour and a
plain grotesque face want small or medium; saturated colour and a
rounded or chunky face want large or full.

**None or small?** Both suit dense tools. None is a statement (strict,
engineered); small keeps the firmness but looks less harsh. Pick none
only if the brand wants that edge.

**Large or full?** The only difference is buttons, fields and tags:
full makes them pills. Pills look casual and are easy to spot as
buttons, but need more side padding and look odd on text fields that
hold long input.

**Why it matters:** this is the setting people notice first after
colour. Too round and a serious product looks like a toy; too square
and a friendly one looks cold.

**Sample projects:** Corpo (brokers, data packed edge to edge) is
small. Playground (kids 7 to 11, touch, bright colour) is large; try
full in the bench too.

## Decided for you

### Size: does a big thing get the same radius as a small thing?

**Question:** Should a checkbox, a button and a dialog all get the
same radius?

**Answer: no. Each role gets its own radius, worked out from the
control height.** The same 8px looks nearly square on a dialog and
nearly round on a checkbox, so one number can't look right on both.

| Role | Used for |
|------|----------|
| detail | Checkboxes, tags, badges, tooltips, menu items |
| control | Buttons, text fields, dropdowns, tabs |
| container | Cards, panels, dialogs, popovers, sheets |

As a share of the control height:

| Choice | detail | control | container |
|--------|--------|---------|-----------|
| none | 0 | 0 | 0 |
| small | 1/16 | 1/8 | 3/16 |
| medium | 1/10 | 1/5 | 3/10 |
| large | 1/6 | 1/3 | 1/2 |
| full | pill | pill | 1/2 |

At full, details are pills too, except checkboxes (below).

**Why it isn't a separate choice:** tying radius to control height
keeps the proportions the same on every project. Playground's bigger
buttons get bigger corners, and a compact section's smaller buttons
get smaller ones, with nothing to set.

**To change it:** change `roundness:`, or the target in the sizing
file.

### Nesting: what about a rounded thing inside a rounded thing?

**Question:** A button sits in the corner of a card. Should both use
their own radius?

**Answer: the inner corner is the outer radius minus the outer
element's border width and the gap between them**, and never less
than 0. Otherwise the gap looks thicker at the corner than along the
sides. `border-radius` sets the outer edge of the border, so the
border's width counts as part of the gap; at bold or heavy lines
(`../borders`) leaving it out shows. The bench shows the difference.

**To change it:** you don't. Components that nest set their inner
radius this way.

### Edges: what touches the screen or another panel?

**Answer: a side that touches the screen edge, or sits flush against
another panel, is square.** A bottom sheet on a phone is rounded on
top and square at the bottom. A table inside a card has square cells;
only the card's outer corners round.

### Meaning: shapes that never change

**Answer: these keep their shape whatever the roundness:**

| Thing | Shape | Why |
|-------|-------|-----|
| Radio button | Circle | It's how people tell it from a checkbox |
| Checkbox | Box, corner at most 1/4 of its size | Not a circle |
| Person avatar, icon-only round button | Circle | Convention |
| Organisation logo | Box, corner at most 1/4 of its size | Not a person |
| Table cells, split panes, docked toolbars | Square | They tile |

An organisation logo uses the container radius, capped at a quarter
of its size: `min(var(--radius-container), 25%)`. It follows the
project's roundness (square at none) but never becomes a circle, even
at full, so a company is never mistaken for a person. GitHub, Slack
and LinkedIn do the same.

### Focus rings

**Answer: they follow the corner.** Browsers draw `outline` along
`border-radius`, so a focus ring needs nothing extra.

## Not yet: corner shape

Newer browsers can draw corners as smooth "squircles" (Apple's look),
bevels or notches with `corner-shape`. Smooth corners look softer at
the same radius; bevels and notches look sci-fi or game-like. Support
is not yet universal, so it stays a later, optional decision. The
bench has a switch for it where the browser supports it.

## Not a project decision

**Decorative shapes:** a blob-shaped play button or a shaped badge is
one component's design, not the project's corners. The buttons tool
(`../buttons/shaped-buttons.html`) covers those.

**Which role a new component uses:** the component's author picks
detail, control or container by what the thing is. One rule of thumb:
anything whose text can wrap onto a second line (an alert, a toast, a
chat message) is a container, however small. A control radius on it
turns into a blob at full.

## Who owns which corners

| Corner | Owner |
|--------|-------|
| How round corners are (roundness, the three roles) | radius |
| Control height, which radius is worked out from | `../sizing` |
| Special button shapes (circle, blob, shaped) | `../buttons` |
| Border widths | `../borders` |
| Shadows, which follow the corner | `../elevation` |
