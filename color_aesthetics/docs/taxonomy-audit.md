# Taxonomy audit

Status: **corrections applied provisionally** in generation profile
version 2 (`src/data/normalizedProfiles.ts`), pending visual review.
Source files (`color-aesthetics.html`,
`color-aesthetics-characteristics.md`) and `src/data/profiles.ts` are
unchanged. Each correction records its class and rationale, and
`tests/normalized.test.ts` checks that every correction names the
verbatim source cell it replaces.

Evidence used: the source description, the reference palette (measured
hues in `refinement/phase1-analysis.md`), and the other characteristics
of the same profile. A correction is made only when at least two of
these agree against the profile cell.

## Categories

- **P: Profile error.** The cell does not describe the aesthetic that
  its own description and palette show.
- **M: Measurement error.** The evaluator misreads the palette.
- **R: Reference mismatch.** The four-color reference omits something
  its description and profile both call for.
- **A: Ambiguous definition.** The characteristic cannot be judged
  reliably as currently defined.

## The 109 baseline mismatches, classified

| Characteristic | n | Class | Aesthetics | Finding |
|---|---|---|---|---|
| Neutral dominance | 20 | A, M | Japandi, Swiss, Corporate, Heritage, Clinical, Industrial, Calm, Earthy, Warm, Fresh, Luxury, Understated, Moody, Romantic, Pastel, Mid-Century, Art Deco, Vintage Print, Synthwave, High-Tech | Describes usage area, which four swatches cannot show (A). Tinted neutrals such as navy, slate and sand count as chromatic (M). Usage-weighted roles with a contextual neutral rule resolve 9 of the 20; the rest are adjacent-level differences. |
| Lightness | 15 | M, A | Minimalist, Scandinavian, Swiss, Heritage, Clinical, Industrial, Calm, Moody, Romantic, Playful, Pop, Art Deco, Vintage Print, Synthwave, Cyberpunk | The mean of a light-to-dark ladder is always mid (M). The source means the colors' tone, not the background (A). Measuring tone and canvas separately leaves 3. |
| Contrast | 12 | A, M | Swiss, Earthy, Fresh, Luxury, Understated, Moody, Romantic, Playful, Pop, Mid-Century, Synthwave, High-Tech | References include a dark text anchor even in "low contrast" aesthetics (Earthy, Romantic, Understated). Pop, Playful, Mid-Century and Fresh get contrast from hue and chroma, not lightness (A). Swiss, Luxury and High-Tech are one level apart at the High/Extreme boundary (M). |
| Hue harmony | 12 | A, M, R, P | Scandinavian, Swiss, Corporate, Clinical, Calm, Fresh, Luxury, Romantic, Playful, Pastel, Cyberpunk, Iridescent | Analogous profiles whose palettes are tonal steps of one hue read as monochromatic (A). The complementary-versus-mixed boundary is arbitrary (Playful, Pastel, Iridescent; M). Swiss lacks blue and Cyberpunk lacks pink and cyan (R). Fresh's citrus yellow is not analogous to mint and aqua (P). |
| Hue diversity | 11 | A, M, P, R | Scandinavian, Corporate, Clinical, Industrial, Calm, Luxury, Romantic, Understated, Vintage Print, Synthwave, Cyberpunk | Single-family "Limited" palettes read as monochromatic (A). Vintage Print's dark violet-gray counts as a hue (M). Synthwave names three hues and shows three, yet is "Limited" (P). Cyberpunk's palette lacks two of its three hues (R). |
| Chroma | 10 | M? | Calm, Fresh, Romantic, Swiss, Playful, Bold, Mid-Century, Art Deco, Vintage Print, High-Tech | Every one measures one level *higher* than the profile. Either the boundaries are too low (M) or the profiles understate. Unresolved; needs visual review. |
| Hue family (extra hue) | 9 | M, P, R | Heritage, Industrial, Calm, Earthy, Pastel, Art Deco, Vintage Print, Iridescent, Neo-Brutalist | Blue-gray, teal and forest green fall on hard arc boundaries (M: Heritage, Industrial, Calm, Vintage Print, Art Deco). Ochre is outside "brown" (M: Earthy). Pastel's mint and soft yellow are in its description but not its profile (P). Iridescent's peach and Neo-Brutalist's red-orange (R, boundary). |
| Listed hue absent | 16 | A, R | Swiss, Heritage, Clinical, Industrial, Calm, Earthy, Warm, Moody, Romantic, Pastel, Mid-Century, Art Deco, Vintage Print, Cyberpunk, Iridescent, Neo-Brutalist | The source calls these "typical tendencies", so a hue family is an allowed set, not a required one (A). Genuine omissions, where the description names the hue too: Swiss (blue), Cyberpunk (pink, cyan), Heritage (burgundy), Art Deco (emerald) (R). |
| Temperature | 4 | P, R, M | Swiss, Bold, Vintage Print, Neo-Brutalist | Bold and Neo-Brutalist are "Mixed" with only warm or neutral hues (P). Swiss is "Neutral–mixed" but its palette lacks blue (R); its neutral field is correct. Vintage Print's muted blue outweighs the paper only because swatches are unweighted (M). |

Approximate totals by primary class: A 45, M 33, R 15, P 9, unresolved
7. Several items have two causes.

## Profiles called out in the brief

| Aesthetic | Finding | Proposal |
|---|---|---|
| Industrial / Utilitarian | Limited diversity contradicts Monochromatic harmony if "limited" means exactly two hues. Reference: one blue-gray family. Mid-gray ground in 100% of baseline palettes. | Definition change (A): Limited = one to two hue families. No data change. Canvas light or dark; "Medium" applies to tone. |
| Understated Elegance | Same contradiction (Limited vs Monochromatic / analogous). 29% of baseline colors were dark brown shades. | Same definition change. Shade-based treatment (see plan) keeps umber intentional rather than accidental. |
| Bold / Provocative | "Mixed" temperature with red, yellow and black. Description and reference are warm. | **P:** Temperature Mixed → Warm. The clash it likely intends is already carried by harmony (Complementary / mixed) and Extreme contrast. |
| Neo-Brutalist | "Mixed" temperature with yellow, orange and green; reference is orange-red, lime, black, off-white. | **P:** Temperature Mixed → Warm, same rationale. |
| Heritage / Traditional | "Warm–mixed" but green, red and gold offer no cool side. The description names navy; the reference's forest green (186°) is cool. | **P:** add *navy* (blue, L ≤ 0.40) to hue family, from the description. Mixed becomes reachable. |
| Japandi | Profile consistent with reference once tone is separated from canvas. Baseline failures were generator defects (mid-gray ground). | No change. |
| Earthy / Organic | Ochre (88°) falls outside "brown" (orange arc). Contrast "Low–moderate" vs a dark green anchor. | Vocabulary fix (M): *brown* covers 40–95°. Contrast unchanged; documented as A. |
| Art Deco | "Warm–mixed" with gold, green and red. Description names midnight blue, and the reference has it (230°). | **P:** add *midnight blue* (blue, L ≤ 0.35) to hue family. |

## Other proposed normalized corrections

| Aesthetic | Cell | Source → normalized | Class | Rationale |
|---|---|---|---|---|
| Synthwave | Hue diversity | Limited → Limited–diverse | P | Description names magenta, cyan and purple; the profile lists three families; the reference shows three. |
| Pastel / Dreamy | Hue family | Pink, violet, blue → add green, yellow | P | Description lists mint and soft yellow; the reference contains both. |
| Fresh / Vital | Hue harmony | Analogous → Analogous / mixed | P | Description pairs citrus with mint and aqua; the reference's yellow sits about 90° from them; accent strategy is Prominent. |

## Definition changes (apply to all profiles; no data edits)

1. **Lightness** describes the tone of the palette's colors. Canvas
   lightness is derived: Light → light canvas; Dark → dark canvas;
   Medium → light canvas preferred, dark allowed; Mixed → either.
2. **Hue diversity**: Monochromatic = one hue family with tonal
   variation; Limited = one or two; Diverse = three or more. Tonal steps
   and tinted neutrals do not add hues.
3. **Temperature** has two parts: the neutral field (canvas, surface,
   foreground tint) and the chromatic colors. Neutral = untinted field,
   colors unconstrained. Mixed = colors include both warm and cool hues,
   each with a meaningful share of chromatic usage.
4. **Hue family** is an allowed set of typical hues, not a required
   set. Coverage of listed hues is reported as a diagnostic, not a
   mismatch.
5. **Neutral dominance** is the usage-weighted share of functionally
   neutral roles (see `palette-composition.md` once approved).

## Vocabulary changes (measurement)

- *brown* covers 40–95° (orange and yellow) so ochre browns count.
- *navy* (blue, L ≤ 0.40) and *midnight blue* (228–270°, L ≤ 0.35) are
  new terms, used only by the Heritage and Art Deco corrections.
- Hue families use fuzzy membership. A hue near a boundary (blue-gray at
  225°, burgundy at 14°) belongs to both neighbors. This resolves the
  arc-naming mismatches classed M above.

## Effect on reference mismatches

Measured with version-2 definitions and generation profiles, the 28
references fail 69 of 252 characteristic checks (`evaluation.md`,
section B). The baseline's 109 was counted under different definitions,
so the two numbers are not directly comparable. The remaining failures
are mostly accent strategy and neutral dominance (role inference on
four swatches is unreliable), plus the reference mismatches listed
below.

## Deliberately not changed

- **Chroma levels** (the one-level-higher pattern). It needs human
  review of the gallery before any recalibration.
- **Contrast** for Pop, Playful, Mid-Century and Fresh. Their contrast
  is chromatic; a separate chromatic-contrast measure is a candidate for
  a later iteration.
- **Reference mismatches** (Swiss blue, Cyberpunk pink and cyan,
  Heritage burgundy, Art Deco emerald, Iridescent peach). The catalog is
  preserved; these are noted, not corrected.
- **Moody** lists red, which the description's "plum" covers only
  loosely. Ambiguous, left as is.
