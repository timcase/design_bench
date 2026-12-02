# Elevation Decisions for a Design System

What you need to understand to choose a project's elevation. Is it a
real decision, what you decide, what is decided for you, and how to
pick. Try the choices on the sample projects in `index.html`.

## Is elevation a real decision?

**Yes, and a bigger one than radius or borders.** Elevation decides
whether the interface looks like flat print or like objects in space.
Radius and borders change the edges of things; elevation changes how
things relate to each other.

**You can't opt out, but you can choose where it shows.** A menu, a
popover or a dialog sits on top of the page whether you plan for it
or not, and it needs something to separate it from what's under it.
So every design system has elevation. The choice is how much of it
shows on things that *don't* float: cards, panels, buttons.

That splits elevation in two:

| Part | Things | A choice? |
|------|--------|-----------|
| Floating | Menus, popovers, toasts, dialogs, dragged items | No |
| Resting | Cards, panels, tiles, list items | Yes |

**What major systems do** (and they disagree, which is why it's a
decision):

- **Material 3** gives cards three styles: elevated (shadow), filled
  (tinted fill) and outlined (line). Elevation is mostly shown with
  surface colour; shadows are kept small and used sparingly. Material
  2, the version people remember, leaned on shadows everywhere.
- **Atlassian** is flat by default. Cards are bordered; "raised" is
  for cards you can drag (Jira, Trello). Overlays (menus, dialogs)
  always get a shadow.
- **IBM Carbon** layers flat colour fills and keeps shadows for things
  that float. Siemens and Equinor say the same in writing: shadows are
  for things that overlap other content.
- **Fluent 2 (Microsoft)** uses shadows widely, on a ramp of six
  sizes from 2 to 64px blur, and windows use lines instead of sharp
  shadows to mark their edges.
- **Neo-brutalism** (indie products, portfolios, some kids' and
  creative tools) uses a hard shadow with no blur on everything: a
  solid offset copy of the box, like a paper cut-out.

**What the choice says.** There's no study like the radius ones; this
is convention. The pattern is consistent across systems, though:

| Flatter | Deeper |
|---------|--------|
| Calm, orderly, document-like  | Tactile, object-like, touchable |
| Lets content and data lead | Lets the containers themselves be seen |
| Packs densely (no shadow room) | Needs space between things |

And separately, how the shadow is drawn:

| Soft shadow (blurred) | Hard shadow (no blur) |
|-----------------------|-----------------------|
| Realistic, light and air | Graphic, printed, drawn |
| Polished, premium, quiet | Loud, toy-like, retro, chunky |
| Disappears when small | Reads at any size |

**It also has jobs beyond feeling:**

- **Order.** A shadow says "this is on top, deal with it first". If
  every card has one, the menu that opens over them has to work harder
  to stand out. Flat resting surfaces make floating things obvious.
- **Affordance.** Things that look raised look like they can be
  picked up or pressed. That's good for draggable cards and big touch
  tiles, and misleading on cards you can't click.
- **Noise.** Like lines, shadows add visual weight per item. Forty
  rows with shadows is a mess; forty rows with dividers is a table.
- **Dark mode.** Shadows barely show on dark backgrounds, so depth has
  to come from lighter surfaces too (see "Decided for you").
- **Contrast.** A shadow alone is not a visible edge. A white card on
  a white page held apart only by a faint shadow can fail WCAG 1.4.11
  if the card is a control (a clickable tile).

## 1. Depth: how do resting things sit on the page?

**Question:** How are cards, panels and tiles set apart from the
page?

**Choices:**

| Choice | Cards are | Feel |
|--------|-----------|------|
| outlined | Page colour with a line | Clean, precise, quiet |
| filled | A tinted fill, no line | Soft, calm, modern flat |
| soft | Page colour with a soft shadow | Polished, airy, tactile |
| hard | A line and a solid offset shadow | Bold, graphic, playful |

| Choice | Examples |
|--------|----------|
| outlined | Atlassian, GitHub, Linear, most admin tools |
| filled | Material 3 filled cards, Apple's grouped settings lists |
| soft | Stripe, Fluent, most marketing pages |
| hard | Neo-brutalist sites, Gumroad |

All four raise floating things (menus, dialogs). The choice changes
how *much* they need to stand out and what their shadow looks like:
soft in outlined, filled and soft; hard in hard.

**Outlined is the default.** It's the quietest and matches thin
borders. Leave `depth:` out unless the project clearly fits another.

**How to pick:** ask these in order.

1. Is the screen packed with data, tables or lists that sit edge to
   edge? Outlined (or filled if lines feel busy). Shadows need gaps
   around them and add noise.
2. Is the brand loud and graphic on purpose, with bold lines and flat
   saturated colour? Hard.
3. Should cards feel like objects you pick up and move (drag and
   drop, big touch tiles, a consumer product that wants to feel
   premium)? Soft.
4. Otherwise, outlined. Pick filled instead if the page already has
   many lines (tables, forms) and cards would add more.

Then check it against borders: hard needs `lines: bold` or `heavy`
(a hard shadow on a 1px outline looks like a printing error).

**Outlined or filled?** Both are flat. Outlined is crisper and works
on any background; filled is softer and less busy but needs a page
colour the fill differs from (it fails on a page that's already
tinted).

**Soft or hard?** Soft says "real light on real objects"; hard says
"drawn". Hard shadows get very loud on big things, so dialogs and big
panels need the offset kept modest.

**Why it matters:** this is the setting that decides whether the
interface feels like a document or like a set of objects. Get it wrong
and a data tool looks like a pile of floating cards, or a playful app
looks like a spreadsheet.

**Sample projects:** Corpo (dense tables, brokers, thin lines) is
outlined; try filled in the bench. Playground (kids, bold 2px lines,
bright colour, touch) is hard; try soft in the bench.

## 2. Hard shadows: which way do they fall?

Only asked when `depth: hard`. Every other depth ignores it.

**Question:** Do hard shadows fall straight down, or down and to the
side?

**Choices:**

| Choice | Looks like | Feel |
|--------|-----------|------|
| down | A key with a ledge under it | Tactile, game-like |
| diagonal | A paper cut-out on a poster | Graphic, retro, loud |

**Down is the default.** Leave `hard-shadows:` out unless the project
wants the poster look.

**How to pick:** is the product meant to be pressed and played with
(touch, children, games)? Down: things look like buttons you can push.
Is it meant to look printed, graphic or retro, like a zine or a
poster? Diagonal.

**Why it matters:** both read as bold, but down says "toy" and
diagonal says "print". Diagonal also widens every card by the offset
on one side, which shows in tight grids.

**Sample projects:** Playground (kids, touch) is down. Corpo doesn't
use hard shadows.

## Settings at a glance

    depth: hard            # outlined, filled, soft or hard
                           # leave out for outlined
    hard-shadows: down     # down or diagonal; only with depth: hard
                           # leave out for down

## Decided for you

### Levels: how many heights are there?

**Answer: four, plus the page.** Most systems have five or six named
levels, but the extra ones are only used for hover. Four covers every
component:

| Level | Used for |
|-------|----------|
| page | Background, inline content |
| resting | Cards, panels, tiles |
| raised | Hovered clickable card, sticky header once scrolled |
| floating | Menus, popovers, tooltips, toasts, dragged items |
| overlay | Dialogs, sheets, drawers (with a scrim) |

What each looks like in each depth:

| Level | outlined, filled | soft | hard |
|-------|------------------|------|------|
| page | nothing | nothing | nothing |
| resting | line or fill | small shadow | line, small offset |
| raised | small shadow | medium shadow | line, larger offset |
| floating | line, medium shadow | line, medium shadow | line, offset |
| overlay | line, large shadow | line, large shadow | line, large offset |

"Sunken" (a well, a kanban column, a code block) is not a level: it's
a tinted fill, `--surface-1` from colour.

**To change it:** you don't. Components pick a level by what they do.

### Floating things always get a line too

**Answer: menus, popovers and dialogs get a 1px `--border` outline as
well as their shadow, in every depth.** A shadow on its own vanishes
in dark mode and over busy content (an image, a map, a chart). The
line keeps the edge visible; the shadow says it's on top.

### Light: where does it come from?

**Answer: from above. Shadows fall straight down** (no sideways
offset), as in Material, Fluent and Atlassian. Straight down looks
right whatever the layout and in right-to-left languages.

Soft shadows are two layers: a tight dark one that defines the edge
and a wide faint one that suggests distance (Fluent's "key" and
"ambient"). Higher levels move further down and blur more; blur is
twice the drop.

Hard shadows fall straight down by default too, so a raised card
looks like a key with a ledge under it. `hard-shadows: diagonal`
moves them down and to the right instead (see 2).

### Strength: how strong are soft shadows?

**Answer: one fixed set, the same for every project.** Soft shadows
appear in three depths (outlined, filled and soft all use them on
menus, dialogs and hover), so a strength setting would touch nearly
every project, and the systems looked at each ship one ramp.
Dramatic shadows suit marketing pages; in an app they compete with
the things that float. Like radius's fixed proportions, it isn't a
choice.

**To change it:** pick a different depth. Soft gives resting cards a
shadow; outlined and filled keep shadows for things that float.

### Shadow colour

**Answer: built from colour's `--color-black`, never a literal
black.** A palette can set its own black, and shadows and the scrim
follow it. Colour supplies no shadow
tokens; elevation mixes `--color-black` with transparent at its own
strengths. Hard shadows use the same colour as lines (the ink
colour), since they are drawn, not lit.

### Dark mode: lighter surfaces, or shadows?

**Answer: both.** In dark mode a floating thing gets a lighter
surface (`--surface-1`, `--surface-2`) *and* keeps its shadow, made
stronger so it still shows. This is what Material 3 and Atlassian do.

**Every level is one step lighter in dark mode, hover included.**
Colour's dark page is a near-black grey (`neutral-95`), with
`--color-black` below it, so shadows do show, but faintly. A hovered
card that only gains a shadow barely changes. So in dark mode raised
cards also step up a surface (page to `--surface-1`, `--surface-1` to
`--surface-2`), the way Atlassian's "hovered" surface tokens do.
Never lighter than `--surface-2`: colour guarantees text and line
contrast only up to there.

In light mode, floating things use the page colour (white on white),
and the shadow and line do the work. That means a menu is
`--background` in light mode and `--surface-1` in dark mode, so
elevation needs surface tokens that switch, built from colour's
neutrals.

### Size: does a shadow grow with the screen or with density?

**Answer: no. Shadows are fixed px**, like borders. A shadow shows
how far something is off the page, not how big it is. A compact
section's card sits at the same height as any other card. Hard
offsets follow the border width, so they look drawn with the same pen
(`lines: bold` gives bigger offsets than `thin`).

### Hover and press

**Answer: only things you can click or drag change height.**

- Hover: resting goes to raised. A card you can't click must not lift.
- Press: goes back down to resting (soft), or slides down onto its
  shadow (hard: the element moves by the offset and the shadow goes,
  like pressing a key).
- Drag: goes to floating while held, then drops back.
- Respect `prefers-reduced-motion`: change height without the slide.

### Combining with selected borders

**Answer: shadows are written as lists, so they combine.** Borders
draws selected states as an inset `box-shadow`. A selected card that
also has a shadow lists both:

    box-shadow: inset 0 0 0 var(--border-width-emphasis) var(--primary),
                var(--selected-shadow);

Elevation tokens never include insets, so they never overwrite a
selected border. They are never `none` either (a flat level is
`0 0 #0000`), since `inset ..., none` is invalid CSS.

**A selected hard card stays raised.** A hard shadow reads as part
of the outline, drawn with the same pen. When a selected card's
outline turns `--primary`, a resting ledge under it reads as a stray
line and the card looks flat. Colouring the ledge to match didn't
fix it on the bench; keeping the card at the raised height (bigger
ledge, lifted by `--selected-shift`) did. In the other depths a
selected card keeps its resting shadow.

### Corners

**Answer: shadows follow `border-radius` on their own.** Nothing
extra is needed. Hard offsets on Playground's 28–32px corners are
checked in the bench; a straight-down offset shows a crescent under
the curve, which reads as intended.

### Stacking: what's on top of what?

**Answer: floating things go in the browser's top layer, not a
`z-index` scale.** `<dialog>` opened with `showModal()` and elements
with the `popover` attribute are drawn above everything, in the order
they opened. So a menu opened from a dialog sits above the dialog,
with no numbers to manage. This replaces the z-index tables older
systems needed (Atlassian's runs from 200 to 800).

`z-index` is left for things inside the page: a sticky header over
scrolling content. A small fixed scale (`--layer-sticky`) covers it.

### Scrims: the dimming behind dialogs

**Answer: overlay level only, and always dark.** A modal dialog dims
the page with `::backdrop`; nothing else does. The scrim is the
darkest neutral at about 50% in light mode and more in dark mode, so
the dialog stands out either way. Elevation owns when it's used and
how strong; colour supplies the neutral (`--color-black`).

Darkening a photo so text on it reads (a gradient or a flat tint
behind a headline) is not a scrim: it's how an image is treated, and
`../imagery` owns it. It builds from the same `--color-black`.

### Pictures: do images get a shadow?

**Answer: no, with one exception.** Images are content, not objects,
so they sit flat (`../imagery`). Product screenshots and device
mockups on marketing pages should look like a window on the page, so
they use the **floating** level: `--floating-shadow` and
`--floating-border`. Not raised, which means "hovered, you can click
this", so a static picture at raised reads as a hover state. Floating
works in every depth, including outlined, where resting things have
no shadow: it's soft in outlined, filled and soft, and a line with a
hard ledge in hard.

## Not decided here

**Glass (blur and translucency).** Apple's Liquid Glass and Windows'
Mica and Acrylic show height with frosted, see-through surfaces.
`backdrop-filter` makes that possible on the web, but contrast changes
with whatever is behind, it costs rendering time, and it's a material
choice that touches colour. Like `corner-shape` in radius, it's a
later, optional decision.

**Neumorphism** (soft shadows and highlights pressed into a same-colour
surface). Edges vanish and controls fail WCAG 1.4.11, so it's not
offered.

**Pressable 3D buttons** (a coloured ledge in a darker shade of the
button, as in Duolingo) are one component's design: `../buttons`.

**Which level a new component uses:** its author picks by behaviour.
Does it overlap other content? Floating or overlay. Does it block the
page until dismissed? Overlay.

## Who owns what

| Thing | Owner |
|-------|-------|
| Depth, levels, shadows, scrim strength, sticky layers | elevation |
| Surface and neutral colours shadows are built from | `../color_palettes` |
| Line widths, which hard offsets follow | `../borders` |
| Corners, which shadows follow | `../radius` |
| Button-specific ledges and pressed looks | `../buttons` |
| Darkening photos behind text; which images float | `../imagery` |
| Timing and curves of lifts, presses, enters | `../motion` |

## Sources

- Material 3 elevation and cards: m3.material.io/styles/elevation,
  m3.material.io/components/cards
- Atlassian elevation: atlassian.design/foundations/elevation
- Fluent 2 elevation: fluent2.microsoft.design/elevation
- Siemens Element: element.siemens.io/fundamentals/elevation
- Equinor EDS: eds.equinor.com (foundation, elevation)
- Josh Comeau, "Designing Beautiful Shadows in CSS":
  joshwcomeau.com/css/designing-shadows
- Neo-brutalist shadows: namethatui.com/styles/neobrutalism
