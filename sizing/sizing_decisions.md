# Sizing Decisions for a Design System

What you need to understand to fill in a `projects/<name>.yaml` file. Each
section is one decision: the question, the choices, and how to pick.

## 1. Target: how big are buttons and fields?

**Question:** How big should buttons, text fields and other things
people click or tap be for this project's users?

**Choices:**

| Choice | Height | Who it suits | Examples |
|--------|--------|--------------|----------|
| small | 32px | Experts who use the app all day and want lots on screen: dashboards, admin tools, trading and finance apps | Jira, IBM Carbon (small) |
| medium | 40px | Most websites and apps: the general public, mixed tasks | Material Design, IBM Carbon (default) |
| large | 56px | Kids, older users, people with motor difficulties, accessibility-first projects | Children's learning apps |

**Medium is the default.** Leave `target:` out unless the users clearly
fit small or large. A number such as `target: 48px` is allowed for the
rare project that fits none of them; it must be at least 24px (WCAG
2.5.8).

**How to pick:** think about who the users are, not what device they
use.

- Are they experts in the app for hours, who trade size for density?
  Small.
- Are they less precise than a typical adult (young, old, or with a
  disability)? Large.
- Otherwise: medium.

**What you don't decide:** mouse or finger. Users have both, and the
system handles it: phones, tablets and touch laptops always get at
least 44px (Apple's guideline and WCAG 2.5.5), whatever you pick.
Screen size has nothing to do with it either.

| Choice | With a mouse or trackpad | With a finger |
|--------|--------------------------|---------------|
| small | 32px | 44px |
| medium | 40px | 44px |
| large | 56px | 56px |

**Why it matters:** too small and people miss what they meant to tap;
too large and dense screens lose room for their content.

**Sample projects:** Corpo (brokers, all-day expert use) is small.
Playground (kids 7 to 11) is large.

## 2. Page: how wide does the content get?

**Question:** On a very wide monitor, does the content stretch edge to
edge, or stop at a maximum width and sit centred?

**Choices:**

| Choice | Max width | Who it suits | Examples |
|--------|-----------|--------------|----------|
| narrow | 64rem (1024px) | Focused, one-thing-at-a-time apps | Games, checkout, forms, onboarding |
| medium | 80rem (1280px) | Most websites and apps | Marketing sites, blogs, SaaS apps |
| full | No limit | Tools where more width shows more data | Dashboards, data tools, maps, editors |

**Medium is the default.** Leave `page:` out unless the project clearly
fits narrow or full.

**How to pick:**

- Does a wider screen let users see more useful data? Full.
- Does the user do one focused thing at a time? Narrow.
- Otherwise: medium.

**This limits the layout, not the text.** Paragraphs are still held to
the measure inside it, so a medium page can hold a sidebar, a column
of text and cards side by side.

**It's a default, not a rule.** One screen can differ, such as a narrow
settings page in a full-width app. Each layout can override it.

**Why it matters:** content stretched across a huge screen looks sparse
and makes the eye travel too far; a limit on a data tool wastes room
the user wanted.

**Sample projects:** Corpo (data-heavy broker dashboard) is full.
Playground (kids doing one activity at a time) is narrow.

## Decided for you

These come from other tools' files, so a sizing file never sets them.

### Growth: what does a bigger screen give?

**Question:** On a big monitor, do things get bigger, or does the
extra room show more of them?

**Answer: whatever the project's text does.** Sizing reads the body
size from the typography file (`scale:` and `scale mobile:`) and makes
buttons, icons and other sizes follow it:

- Text stays the same size on every screen, so sizes stay too, and
  wide screens show more. Corpo: 16px text everywhere.
- Text grows on wider screens, so sizes grow by the same proportion.
  Playground: text grows from 16px to 18px, so its 56px buttons grow
  to 63px.

**Why it isn't a separate choice:** text and buttons that grow
differently look broken. Taking it from typography means they can
never disagree.

**To change it:** change the body size in the typography file.

### Measure: how long can a line of text be?

**Question:** What is the longest a line of running text should be?

**Answer: 65 characters, for every project.** Typography owns this
(decision 8 in `../typography/12_typography_decisions.md`) and defines
it once as `--measure: 65ch` in its tokens. Paragraphs, the Center
layout and anything else that limits line length read that value.

**Why it isn't a separate choice:** readability research puts good
line length at 45 to 75 characters, and 65 suits nearly everything.
Because it's counted in characters, bigger text automatically gets a
wider column, so projects with large text (such as kids' apps) need
no change.

**To change it:** a project that truly needs a different line length
would get an optional line in its typography file. None has needed
one yet.

### Density: do controls shrink and grow with spacing?

**Question:** When a section is marked compact or spacious (spacing's
`data-density`), do buttons and fields change size along with the
gaps?

**Answer: yes, always.** Control sizes multiply by the same density
as spacing (compact 0.8, default 1, comfortable 1.2, spacious 1.4),
but never go below 24px with a mouse or 44px on touch.

| Density | small (32px) | large (56px) |
|---------|--------------|--------------|
| compact | 26px (44 on touch) | 45px |
| default | 32px (44 on touch) | 56px |
| spacious | 45px | 78px |

**Why it isn't a separate choice:** tight gaps around full-size
buttons look wrong, and a project that never marks a section compact
or spacious sees no change anyway.

**To change it:** mark the section with a different density.

## Not a project decision

These are sizes a project file doesn't set, because the right value
depends on the content of one screen, not on the kind of project.

### Layout sizes

**What they are:** the sizes inside the layout building blocks (the
Every Layout primitives).

| Value | What it controls | Default |
|-------|------------------|---------|
| Sidebar width | How wide a sidebar wants to be | 16rem |
| Sidebar switch point | Below this share of the space, the main area stops shrinking and the sidebar drops underneath | 55% |
| Switcher threshold | Items sit side by side until the container is narrower than this, then stack | 40rem |
| Grid minimum column | The narrowest a grid item gets before the grid drops a column | 15rem |

**Why they aren't project settings:** one project needs different
values on different screens. A sidebar of icons is narrow and a
sidebar of filters is wide; a grid of stat cards has narrow columns
and a grid of photos has wide ones. No single project-wide value is
right.

**How to change them:** each layout keeps its default, and each use
overrides it where its content needs, as Every Layout does.

## Who owns which sizes

| Size | Owner |
|------|-------|
| Height of buttons, text fields, dropdowns, tabs, table rows, list items, checkbox tap areas | sizing |
| How a button looks (shape, colours, styles, padding) | `../buttons` |
| Icon sizes and which icon set | `../icons/icons_decisions.md` |
| Line length (`--measure`) | `../typography` |

**Control heights live in sizing** because many kinds of component
share them. A button next to a search field must be the same height,
which only works if both read one value. Sizing makes that value from
`target:` and density; buttons, forms and tables read it.

**Icon sizes live in the icons tool** because they depend on how the
icon set is drawn and trimmed. Icons next to text match the text
size, so need no number. Standalone icons are half of
`--control-height`, on a 4px step, so they follow target, growth,
density and the touch minimum with no icon setting in sizing:
Corpo 16px (24px on touch), Playground 28 → 32px. Details in
`../icons/icons_decisions.md`.
