# Motion Decisions for a Design System

What you need to understand to choose a project's motion: is it a
real decision, what you decide, what is decided for you, and how to
pick. Try each choice on its own in `explore.html`.

## Is motion a real decision?

**Yes, but a smaller one than it looks.** Motion does two jobs:

1. **It explains what happened.** A menu that grows out of its button
   says where it came from. A toast sliding in from the edge says
   something arrived. A button that dips says the press registered.
2. **It carries personality.** The same colours and type feel
   different when one app moves crisply and another springs.

The first job is usability, so it is the same for every project. Only
the second is a choice. When each component picks its own speed and
curve, the app feels slightly off even if each piece looks fine; the
system's job is that every menu, toast and dialog agrees.

**What major systems do:**

- **IBM Carbon** splits motion into *productive* (quick, barely
  noticed, for work) and *expressive* (vivid, for important moments),
  with a fixed duration scale. This is the closest model to ours.
- **Material 3** has a duration scale and named curves (standard,
  emphasized); its newer expressive style adds springs.
- **Apple** uses springs throughout, described by how bouncy they are
  rather than by duration.
- **Fluent 2** has a duration ramp and a small set of curves.

They agree on the rules (exits faster than entrances, ease-out to
arrive, durations by size) and differ mainly in character: how much
things travel and whether they bounce.

## What you decide: one setting

    motion: subtle | expressive      # leave out for subtle

| | subtle (Corpo) | expressive (Playground) |
|---|---|---|
| Durations, fast / mid / slow | 100 / 150 / 200ms | 150 / 250 / 400ms |
| Entrance curve | gentle ease-out | strong ease-out |
| Entrance movement | same ease-out | spring, about 15% overshoot |
| Menus travel | 4px | 14px |
| Toasts and dialogs travel | 8px | 28px |
| Grow from | 98% | 88% |
| Pressed button | doesn't shrink | 94% |
| Stagger | none | 30ms |

**Choose subtle** for tools people use all day, dense data, serious
or regulated work: motion that explains a change and gets out of the
way. **Choose expressive** for products that should feel physical and
fun: things you poke, kids, games, consumer apps with personality.
Leave it out and you get subtle; playful motion should be chosen on
purpose.

### Why one setting and not speed, curve and amount separately

They have to agree. A 14px spring in 150ms feels rushed; a 4px fade
over 400ms feels sluggish; a spring needs time to settle. Separate
settings would mostly produce bad combinations. One setting picks a
combination that works.

### Why two values and not three

A middle value (`standard`: 8px, scale from 95%, strong ease-out, a
little slower than subtle) was tried in the explorer. It felt too
close to subtle to be worth choosing. People notice *qualitative*
differences (does it bounce, do cards lift, do lists stagger), not
4px versus 8px. Add a third value only when a real project needs one;
a likely candidate is `lively`: one small overshoot and a small
stagger, no full spring.

### Why there is no speed setting

Duration is mostly usability: hover has to be fast because people do
it hundreds of times. A setting that slows everything down mostly
produces sluggish apps. Expressive is a little slower only because
its things travel further.

## What is decided for you

**Durations by role.** Fast for hover and press, mid for menus,
popovers, tooltips and toasts, slow for dialogs, sheets and drawers.
Bigger things that travel further take longer; things people do
often are quick. Under 100ms reads as instant; over about 500ms reads
as waiting.

**Curves by purpose.** Things arriving ease out (start fast, settle).
Things leaving ease in (gather speed and go). Things moving while
staying on screen ease in and out. Linear is only for spinners and
progress bars.

**Exits are two thirds of the entrance, with ease-in, and never
spring.** Once someone is done with a thing they want it gone; a
bounce on the way out reads as reluctance.

**Opacity never springs.** A spring overshoots past 1 and the fade
flickers. Springs drive only `translate` and `scale`.

**A spring sets its own duration.** Its movement runs until it
settles (about 800ms for expressive), though most of the travel is
over in the first 300ms. The fade that goes with it keeps the role's
duration. Hence the `-move` durations.

**Things grow from where they come from.** Menus from their trigger,
toasts from their edge, dialogs from the centre. Motion from the
wrong place reads as a glitch.

**Transitions for anything reversible.** Hover, press, open and close
can be interrupted; transitions turn around smoothly from where they
are, keyframe animations jump. Animations are for one-way events.

**Only cheap properties move.** `translate`, `scale`, `rotate`,
`opacity`. Animating `box-shadow`, size or position repaints every
frame.

**Reduced motion keeps fades and removes travel.** People with
vestibular disorders can feel sick from sliding and zooming. Under
`prefers-reduced-motion` distances become 0, scales 1, the stagger 0,
and every duration 100ms (67ms to exit). Fades and colour changes
stay, because they still explain what happened and don't cause the
problem. The tokens do this themselves, so components don't need
their own media query.

**Fixed on `:root`.** Durations and distances don't grow with the
screen or follow density.

## How motion meets elevation

**Motion doesn't follow `depth`.** A flat, outlined design can have
springy menus; a shadowed one can move calmly. Corpo and Playground
happen to pair outlined with subtle and hard with expressive, but the
two settings stay independent.

**Elevation owns distance, motion owns timing.** Elevation decides
how far a card lifts and presses (`--raised-shift`,
`--pressed-shift`). Motion decides how long that takes and on what
curve: `--duration-fast` and `--ease-enter`. A hard press is two
changes (the slide and the shrinking ledge) on one timing, or the card
looks like it sinks through its shadow.

Elevation's bench and README use these tokens (done by the elevation
session). Because motion's tokens can't zero elevation's shift
tokens, components set `translate: none` on shifted states under
reduced motion; the shadow and surface still change.

## Dragging, scrolling and view changes

These need no new tokens; each is a rule on the existing ones.

**Dragging.** Picking up is a press that lifts: elevation's floating
level at `--duration-fast`. While held, the item follows the pointer
exactly, with no transition, because anything else feels like lag.
On drop it settles into its place with the entrance movement
(`--duration-mid-move`, `--ease-pop`), so it springs in expressive
and glides in subtle. The others make room with `--ease-move`: they
are moving while staying on screen.

**Sticky header.** It rises from resting to raised once the page
scrolls, over the first `--space-1` of scroll. It follows the scroll
position, not a clock, so no duration applies:
`animation-timeline: scroll()` fades a pseudo-element that carries
the raised shadow, with no script. Not movement, so it stays under
reduced motion. Where scroll timelines aren't supported the header
stays resting, which is fine.

**View changes** (tabs, a page within an app). View Transitions, on
the mid role, not slow: people change views often, so it has to be
quick. The old view leaves like any exit; the new one fades in and
slides from the side it is on (the next tab from the right, going
back from the left) by `--motion-distance-far`. Capture only the
part that changes, so the rest of the page (the tab indicator)
keeps its own transitions. Under reduced motion the distance is 0,
so it becomes a crossfade. Rows in a new view don't also stagger.

**Lists.** A list that loads staggers in. A new item arrives with an
entrance and the others make room with `--ease-move`. Switching to
another view of the list is a view change, not a reload.

## Still open

- **Cross-document view transitions** (`@view-transition`), for
  multi-page sites. Same timing as view changes; not tried yet.
- **Shared-element morphs** (a thumbnail growing into a page). Likely
  the slow role with `--ease-move`; not tried yet.
- **Spinners and progress.** Linear and continuous; under reduced
  motion slowed rather than stopped. Not part of the tokens yet.
