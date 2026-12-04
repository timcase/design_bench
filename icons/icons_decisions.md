# Icon Decisions for a Design System

What you need to understand to choose a project's icons. Is it a real
decision, what you decide, what is decided for you, and how to pick.
Compare the candidates on the sample projects in `index.html`.

Draft: the open questions at the end are still to be settled.

## Is the icon family a real decision?

**Yes, and it works like choosing a typeface.** A family's geometry
(its corners, its line ends, how much it draws) gives every screen a
voice, and no token can produce it. Two families on one screen look
like parts from different kits, so a project uses one.

**Choose a family, not a vendor.** Vendors group icons their own way.
Font Awesome sells several families (Classic, Sharp, Duotone), each
in several weights. Streamline sells many separate families (Core,
Plump, Flex, Freehand), each with one stroke. Phosphor is one family
in six weights, the closest thing to a typeface. A family is one
design: icons drawn by one hand, in the weights and fills it comes in.

**Three traits tell families apart**, the way categories tell faces
apart:

| Trait | Choices | Reads as |
|-------|---------|----------|
| Corners, line ends | sharp, squared, rounded, soft | precise to friendly |
| Fill | outline, solid, duotone | quiet to bold |
| Detail | minimal, medium, detailed | neutral to characterful |

## Two kinds of icon

**Interface icons** are verbs and places: search, close, settings,
expand, edit. Every app needs the same 50 to 100 of them, users know
them already, and they sit at text and control sizes. A family that
lacks one is out.

**Domain icons** are the nouns of one project's subject: a bird or a
bug for Playground, a portfolio or a report for Corpo. They say what
a thing is: category chips, the type at the start of a list row, map
pins, picker options, badges. Each project has its own list, and
coverage of that list is what decides between families that pass on
interface icons.

## 1. Family: which icons does the project use?

**Question:** Which icon family draws every icon in this project?

**Choices:** any family with a profile in `src/families.ts`. Those on
the bench:

| Family | Corners | Fill | Weights | Licence |
|--------|---------|------|---------|---------|
| Font Awesome Classic | rounded | outline, solid, duotone | 5 drawn | Pro |
| Font Awesome Sharp | sharp | outline, solid | 4 drawn | Pro |
| Phosphor | rounded | outline, solid, duotone | 6 drawn | MIT |
| Material (3 kinds) | squared to sharp | outline, solid | variable | Apache |
| Solar | soft | outline, solid, duotone | 5 styles | CC BY |
| MingCute | soft | outline, solid | 1 + fill | Apache |
| Lucide, Tabler, Iconoir | rounded | outline | stroke only | MIT, ISC |
| Hugeicons (free) | rounded | outline | stroke only | MIT |
| IBM Carbon | sharp | outline | 1 | Apache |
| Fluent UI System | rounded | outline, solid | 1 + fill | MIT |
| Heroicons | rounded | outline, solid | 1 + solid | MIT |

**There is no default.** Like a typeface, the build stops until the
project names one.

**How to pick:**

1. Does it sound like the project? Look at a whole row next to the
   project's type and lines. The icons should look drawn with the same
   pen as the text and borders, with corners that agree with the
   project's `roundness:`.
2. Does it have every interface icon, and the project's domain icons?
   A missing bird rules a family out for a nature app, however good
   it looks.
3. Does it hold up at 16px? Settings and trophy turn to mush first.
4. Does it have the weights `lines:` needs (see Style, below)?
5. Can you use it? Licence, attribution, and whether it is still
   maintained.

The tell set on the bench (settings, bell, star, close, calendar,
bird, trophy, heart) shows most of this in eight icons.

**Why it matters:** icons are on every screen, in every button and
row. A family that doesn't match the type and lines makes the whole
design look assembled.

**Sample projects:** Corpo (data tables, 400-weight Inter, small
radius) uses Font Awesome Sharp. Playground (700-weight Bricolage,
large radius, kids) uses Phosphor. The automotive blog (photography
first, thin lines) uses Tabler: quiet outlines that step back from
the photos, redrawn with its 1px pen, with plenty of car icons.

## 2. Domain icons: what are the project's own nouns?

**Question:** Which things in this project's subject get an icon?

**Answer:** a list of the project's nouns. The build checks each one
against the family and stops, naming the missing icons, when the
family lacks one.

**When the family lacks one**, in order of preference:

1. Use the family's nearest match (a feather for a bird), if users
   will still recognise it.
2. Draw the missing icon in the family's style.
3. Use an illustration instead (`../imagery`).

**Never take it from a second family.** One borrowed icon breaks the
look on every screen it appears.

**Sample projects:** Corpo lists equities, cash, mandate and report.
Playground lists plants, mammals, birds, trees, bugs, weather, trophy
and rare find.

## Settings at a glance

| Setting | Choices | Default |
|---------|---------|---------|
| `family:` | a family profile | none: required |
| `domain:` | the project's nouns | none |

Everything below is worked out from these and from other tools.

## Decided for you

### Style: which weight?

**Answer: the one that matches `lines:`** from `../borders`. Icon
strokes, borders and text weight should look drawn with the same pen,
so each family profile says which of its styles goes with thin, bold
and heavy lines.

| Family | thin | bold | heavy |
|--------|------|------|-------|
| Font Awesome Sharp | light | regular | solid |
| Phosphor | regular | bold | fill |

**Families with one line style** (Lucide, Tabler, Iconoir) are redrawn
instead: the stroke is set so that at 16px it is as wide as the
border, and it scales with the icon. **Families with one filled
style** (Carbon) can't follow; the build warns when such a family
meets bold or heavy lines.

### Size next to text

**Answer: Every Layout's Icon.** An icon beside text is one capital
letter tall (`1cap`, with `0.75em` where `cap` isn't supported) and
sits on the baseline, so it lines up with the capitals the way a
letter does. The gap after it is a spacing value.

    .icon { height: 0.75em; height: 1cap;
            width: 0.75em; width: 1cap; }
    .with-icon { display: inline-flex; align-items: baseline; }
    .with-icon .icon { margin-inline-end: var(--space, 0.5em); }

Every Layout assumes the drawing fills its box. Most families leave
padding around it: Font Awesome fills about 90% of its box, most
24-grid families about 80%, Material about 65%. So **the build trims
each family's box** by its measured padding when it writes the
project's sprite. One trim for the whole family, from the median of
its interface icons, keeps the family's own balance between icons (a
circle drawn a little larger than a square stays that way). After the
trim, the CSS above is right for every family, with no per-family
numbers.

On the bench, Inter at 13.3px gives a 9.7px box in every family, and
the drawings come within half a pixel of the capitals.

Because it is counted from the text, it grows and shrinks with the
text: no token per text size.

### Size on its own

**Answer: half the control height, on a 4px step**, for icons that
stand alone: icon-only buttons, nav items, list-row types. It follows
`--control-height` from `../sizing`, and so the project's `target:`,
the screen and density.

| Project | Control | Icon |
|---------|---------|------|
| Corpo (small) | 32px (44px on touch) | 16px (24px on touch) |
| Playground (large) | 56 → 63px | 28 → 32px |

`--control-height` already includes sizing's touch minimum, so icons
follow it on touch screens too. Sizing agreed this rule and left the
token with icons.

Larger uses (picker options, badges) are a multiple of it in the
component. Since boxes are trimmed, a 16px icon is a 16px drawing in
every family.

### Largest size

**Answer: four times the standalone size** (Corpo 64px, 96px on
touch; Playground 112 → 128px). Families are drawn to be read at 16
to 24px and look thin and empty when blown up. Anything bigger is an
illustration, or stays at the cap. Agreed with imagery.

### Colour

**Answer: the text colour** (`currentColor`). An icon takes the colour
of whatever it sits in, so a primary button's icon is `--on-primary`
and a muted label's icon is muted. Duotone styles draw their second
tone at 40% of the same colour.

## Rules components follow

- **Hide decorative icons** from screen readers (`aria-hidden="true"`)
  when a text label says the same thing.
- **Name icon-only buttons** (`aria-label`, WCAG 4.1.2) and give them
  a tooltip with the same words.
- **Contrast:** an icon that carries meaning on its own reaches 3:1
  against its background (WCAG 1.4.11). Text colours already do.
- **Selected things change colour.** Switching outline to filled when
  selected is allowed only when the family draws both with the same
  shapes.
- **Directional icons flip** in right-to-left languages (arrows,
  chevrons); others don't.
- **Delivery:** inline SVG or a sprite of the icons the project uses,
  with boxes trimmed as above, not an icon font. Fonts fail when
  blocked, blur on some screens, and are read aloud as letters.

## Not decided here

**Illustrations and photos** belong to `../imagery`, which decides
where each appears. The line between them is the job, not the size:
an icon *labels* (one glyph with text or in a control, naming a
thing); an illustration *depicts* (a scene or character filling a
placement such as an empty state, onboarding or success). Where a project
has no illustration for one of those placements, imagery falls back to a
large domain icon with text, within the size cap above. Picker options
and badges stay icons. There are no hybrids: an illustration of a bird
is drawn, not the bird icon enlarged. A broken or missing picture
shows the `image` icon, and a missing avatar the `user` icon.

**How an icon sits in a button** (gap, padding, an icon-only button's
shape) belongs to the button component. `../buttons` has no owner yet.

**Logos and brand marks** are not icons and don't follow the family.

**Animated icons** follow `../motion`.

## Open questions

- **Corpo's sample family:** Font Awesome Pro can't go in a public
  `dist`. If the samples must be shareable, IBM Carbon is the open
  alternative (sharp, complete for Corpo, but one weight).

## Who owns which icons

| Part | Owner |
|------|-------|
| Family, domain list, coverage, style, size and stroke of icons | icons |
| Control height that standalone icons follow | `../sizing` |
| Line weight (`lines:`) that the style follows | `../borders` |
| Icon colours (through the text colours) | `../color_palettes` |
| Text and cap height that inline icons follow | `../typography` |
| Illustrations, photos, spot art | `../imagery` |
| Icon placement inside buttons | `../buttons` (no owner yet) |

## Sources

- Heydon Pickering and Andy Bell, Every Layout, "Icon": icons one cap
  height tall, aligned on the baseline.
- Apple, SF Symbols: symbols scale and align with the text's cap
  height. Human Interface Guidelines, "SF Symbols".
- GitHub Primer, Octicons: 16px icons beside 14px text.
- Font Awesome docs, "Sizing icons": icons sized relative to text.
- WCAG 2.2: 1.4.11 Non-text Contrast; 4.1.2 Name, Role, Value.
