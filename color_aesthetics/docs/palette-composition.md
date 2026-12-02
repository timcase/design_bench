# Palette composition

Version 2 represents a palette as six **roles** mapped onto a set of
distinct colors. Roles may share a color, so a palette has three to six
colors. This is a model of how colors are used, not a semantic token
system: there are no states, scales, themes or exports.

## Roles and default weights

| Role | Default weight | Meaning |
|---|---|---|
| Canvas | 40% | Page background. Light (L 0.94–0.985) or dark (L 0.12–0.20). |
| Surface | 20% | Panels and cards: a small lightness step from the canvas (2.5–6% darker on light, 4–8% lighter on dark). |
| Foreground | 10% | Text and icons. Placed at the contrast distance from the canvas. |
| Primary | 15% | The main color. |
| Secondary | 10% | A supporting color: the middle hue when there are three, otherwise a tonal variant of the primary. |
| Accent | 5% | Highlights. Takes the last hue in the set. |

The weights are **design assumptions**, not measured usage. They steer
three things:

- the neutral-dominance measurement (usage-weighted)
- the temperature measurement (field and colors weighted separately)
- the role-aware diversity distance

Generation profiles may override them, with a rationale
(`src/data/normalizedProfiles.ts`). Current overrides:

| Aesthetic | Change | Rationale |
|---|---|---|
| Minimalist | Canvas 45%, surface 25%, primary 10%, secondary 5% | Neutral field covers almost everything. |
| Swiss / International | Accent 10%, secondary 5% | Accents are deliberate and visible. |
| Playful, Pop | Canvas 30%, surface 15%, primary 20%, secondary 15%, accent 10% | Color covers large areas. |
| Neo-Brutalist | Canvas 35%, primary 20%, accent 10%, secondary 5% | Vivid flat color fills large blocks. |

## Field color (version 3)

Each generation profile sets how colored canvases and surfaces are
rendered. **Soft** (the default) uses a pale tint on a light canvas or
a deep shade on a dark canvas, near the canvas lightness and at
relative chroma ≤ 0.35. **Bold** uses full-strength color and is
reserved for Pop and Neo-Brutalist, with rationale. The independent
review found full-strength fields overwhelmed soft aesthetics.

The foreground is chosen last: the lightest (light canvas) or darkest
(dark canvas) neutral that reaches the target ratio against both canvas
and surface, never below 4.5:1.

## How neutral dominance shapes the composition

| Neutral dominance | Functionally neutral roles | Neutral use (default weights) |
|---|---|---|
| Very high | Canvas, surface, foreground; the primary is a muted tint | ≈ 85% |
| High | Canvas, surface, foreground | 70% |
| Medium | Canvas, foreground; the surface is colored (v3: a soft tint of the primary hue, or the primary itself when bold) | 50% |
| Low | Surface, foreground; the canvas is colored | 30% |

Measured classes: very high ≥ 82%, high ≥ 62%, medium ≥ 40%, low below
that.

A colored canvas needs a hue that can hold chroma at canvas lightness.
For a light canvas the generator uses the hue whose cusp is closest to
the canvas lightness, and lets the canvas sit slightly lower
(L ≈ 0.88–0.93). Blues and violets cannot hold much color that light,
so a low-dominance palette built on them may end up with a near-neutral
canvas. The generator reports this in a note.

## Sharing

Roles share a color when:

- the accent strategy is **None**: the accent is the primary
- neutral dominance is **Medium** and field color is bold: the surface
  is the primary
- two roles come out within 0.02 OKLab of each other, which is too close
  to tell apart, so they are merged

## Two kinds of neutrality

Kept separate (`src/color/neutrality.ts`):

- **Perceptual neutrality** is intrinsic to a color.
  - *Neutral*: C < 0.025, reads as gray.
  - *Tinted*: C < 0.045 and relative chroma < 0.30. A gray with a visible
    cast: warm gray, slate, sand.
  - *Chromatic*: everything else, including pastels and navy
    (C ≈ 0.06–0.08).
- **Functional neutrality** belongs to a role in a composition.
  - A field role (canvas, surface, foreground) is functionally neutral
    when its color is neutral or tinted. The foreground is also neutral
    when muted relative to the palette (below 40% of its highest chroma,
    relative chroma below 0.35). Version 3: a clearly chromatic canvas
    or surface counts as color even when pale; a pink page is a colored
    page.
  - A color role (primary, secondary, accent) is functionally neutral
    only when its color is perceptually neutral, or tinted and muted in
    context.

So navy is a neutral foreground beside neon colors, and a color in an
all-muted palette. A gray accent is a neutral, and a yellow canvas is a
color.

The first threshold tried for "tinted" (C < 0.075) classified pastels as
neutral, which made Pastel's colored panels count toward neutral
dominance. It was lowered to 0.045 after the first evaluation run.

## Reference palettes

Reference palettes have no roles, so `inferRoles()` assigns them:

- canvas: the lightest color if it is light and not strongly colored,
  else the darkest if it is dark
- foreground: the color farthest in lightness from the canvas
- surface: the least chromatic remaining color, if it is not chromatic
- primary, secondary, accent: the rest, by descending chroma

The heuristic misreads some palettes, such as Cyberpunk, which has both
a near-black and a near-white candidate canvas. Treat reference
measurements as approximate.

## Limits

- Weights are a single default layout. Real interfaces vary widely.
- The composition preview in the app and gallery is abstract. It shows
  where each role would be used, not how a real interface looks.
- Accent strategy can only be measured approximately from roles.
