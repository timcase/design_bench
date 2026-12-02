# Palette generation (version 3)

Version 3 applies fixes from the independent review
(`review/review-response.md`):

- text contrast floor of 4.5:1 on canvas and surface, with contrast
  levels as ratio bands above it
- an explicit field-color setting (soft by default, bold for Pop and
  Neo-Brutalist)
- dark canvases only where lightness accepts Dark or Mixed, at most one
  other-side variant per set

Sections below describe version 2 except where they note version-3
changes; the definitions table reflects version 3.

How the nine characteristics become palettes, what each characteristic
means numerically, and what the evidence shows. Related documents:

- `palette-composition.md`: roles, weights, neutrality
- `taxonomy-audit.md`: profile corrections and their rationale
- `refinement/gamut-feasibility.md`: tone-placement study
- `evaluation.md`: generated report
- `visual-evaluation.md`: human review process
- `baseline/`: frozen version-1 results

## 1. Data model

| Concept | Source | Holds |
|---|---|---|
| Aesthetic | `src/data/catalog.ts` | Verbatim catalog data plus an authored `signature` |
| AestheticProfile | `src/data/profiles.ts` | The nine characteristics, source cells verbatim |
| GenerationProfile v2 | `src/data/normalizedProfiles.ts` | Source profile plus documented corrections, an explicit **treatment**, and **composition** weights |
| Palette v2 | `src/generator/types.ts` | Distinct colors, a role → color map (roles may share), weights, resolved settings, seed, measurement, conformance, notes |

The catalog and its filters use the source profiles. The generator uses
generation profiles only, and never reads names or descriptions.

## 2. Definitions (version 2)

All values are OKLCH. Relative chroma is chroma divided by the hue's
cusp chroma (the most sRGB can show at that hue).

| Characteristic | Generated as | Measured as |
|---|---|---|
| Lightness | Canvas side (light: L 0.94–0.985; dark: 0.12–0.20; v3: dark only for Dark or Mixed lightness) plus a tone target for color roles (light 0.80, medium 0.58, dark 0.45, mixed 0.60) | Light: light canvas and tone ≥ 0.60. Medium: tone 0.40–0.75, either canvas. Dark: dark canvas. Mixed: light or dark canvas. |
| Contrast | v3: WCAG ratio of foreground (text) against the weaker of canvas and surface: low 4.6–6, moderate 6–9, high 9–14, extreme ≥ 14; never below 4.5. Foreground is the lightest (light canvas) or darkest (dark canvas) neutral reaching the target. | Same ratio, classified at 6 / 9 / 14 |
| Chroma | Relative chroma of color roles: very low 0.03–0.10, low 0.12–0.25, medium 0.25–0.50, high 0.50–0.78, very high 0.78–1.00, narrowed by treatment | Most colorful non-neutral role |
| Neutral dominance | Which roles are neutral (see composition doc); v3: colored fields are soft tints unless the profile's field color is bold | Usage-weighted share of functionally neutral roles |
| Temperature | Field tint (warm 72°, cool 245°, mixed: dominant hue at 60% strength, neutral: none) plus hue nudges up to 12° toward 55° or 235° | Field and colors separately. Warm or cool: field or overall warmth. Neutral: untinted field. Mixed: warm and cool hues each ≥ 25% of chromatic use. |
| Hue family | Primary hue sampled inside its family arc; other hues projected into the profile's arcs | Fuzzy membership: each hue cluster must belong (≥ 0.25) to an allowed family |
| Hue diversity | 1 / 2 / 3 hues; monochromatic harmony forces 1 | Clusters of non-neutral colors (hue angle < 25° or chroma-aware ΔH < 0.02 merge). Monochromatic ≤ 1, **Limited ≤ 2**, Diverse ≥ 3. |
| Hue harmony | Analogous ±28–42°, complementary +180° (±15°), triadic ±120°, spectral 35–55° steps, mixed or primary by family | Analogous span ≤ 75°, spectral (≥ 3 hues in even 25–70° steps), complementary (a pair ≥ 150° plus neighbors within 45°), triadic, primary (red, yellow and blue), else mixed. "Mixed" accepts any arrangement of two or more hues. |
| Accent strategy | Chroma distribution across primary, secondary and accent; "none" shares the accent with the primary | Approximate: shared → none; similar L and chroma → blended; accent clearly strongest → prominent; similar strength, distinct hues → multiple; else restrained |

What changed from version 1, and why:

- Lightness is no longer the background's lightness. This caused the
  mid-gray canvases.
- "Limited" accepts one hue. Single-family aesthetics such as Corporate
  could not otherwise comply.
- Neutral dominance is weighted by use instead of counting swatches.
- Temperature separates the neutral field from the colors.
- Hue families have soft boundaries.

## 3. Treatment and gamut-aware placement

Each generation profile names its accepted treatments, for example
"Deep / earthy" for Heritage, with a rationale.
`src/color/placement.ts` places each color role:

1. The requested relative chroma defines the hue's feasible lightness
   band.
2. Position u is measured from the hue's own cusp: -1 is the darkest
   shade, 0 the cusp, +1 the lightest tint. The treatment limits u:
   - clear: -0.15 to 1
   - muted: -0.30 to 0.60, lower 60% of the chroma range
   - deep: -1 to -0.20
   - earthy: -0.85 to -0.10, lower 60% of the chroma range
3. The tone target picks u inside that window, with seeded jitter.
4. Hue-term limits (navy L ≤ 0.40, gold L 0.55–0.85, jewel tones
   L ≤ 0.50) lower chroma in 20% steps until the window meets them; if it
   never does, lightness is clamped.
5. The color is mapped into sRGB at constant lightness and hue.

No hue is special-cased. Yellow comes out light under "clear" because
its cusp is light, and olive only under deep or earthy. The feasibility
study, run before integration, found and fixed a flaw in the first
design (a linear band position still produced olive under "clear").
Unreachable tone targets are common at very high chroma: chroma wins and
lightness follows the hue.

**Muddiness criterion** (diagnostic): a clearly chromatic color
(C ≥ 0.045, relative chroma ≥ 0.20) in the 55–135° range more than 0.25
below its cusp lightness. These hues change color name when darkened
(orange becomes brown, yellow becomes olive), unlike blue (navy) or
green (forest). Such colors are intended under deep and earthy
treatments and unintended elsewhere. Olive, mustard and brown are not
banned; they appear where the profile's treatment calls for shades.

## 4. Algorithm

`generateCandidates(profile, settings, seed)` in
`src/generator/generate.ts`:

1. **Select settings.** Enumerate every valid combination of accepted
   values: the nine characteristics, treatment, and canvas side.
   Combinations that put a cool dominant hue under a warm temperature
   (or the reverse) are dropped when an alternative exists.
   - Candidate 1 takes the preferred values.
   - Each next candidate maximizes its minimum weighted difference from
     those already chosen, with seeded tie-breaking.
   - Visual-impact weights: canvas side and dominant hue 3; treatment,
     chroma and harmony 2; others 1–1.5.
   - Settings repeat only when the profile allows fewer than four
     combinations, and a note says so.
2. **Frame.** Canvas, foreground at the contrast distance, and surface.
3. **Hues.** Primary hue, then harmony targets fitted to the profile's
   arcs. A target that collapses onto an existing hue is skipped, never
   forced. "Mixed" temperature swaps in an opposite-side hue when the
   profile has one.
4. **Composition.** Neutral roles and sharing from neutral dominance
   and accent strategy.
5. **Placement** of primary, secondary and accent (section 3). Merge
   colors closer than 0.02 OKLab.
6. **Measure** and check conformance. Up to six attempts per candidate
   keep it away from earlier candidates; the 0.05 role-distance target
   is a diagnostic, not a gate.

**Determinism.** Every random choice comes from a seeded mulberry32
stream keyed by seed, aesthetic, generator version, candidate and
attempt. URLs carry `gen=2`. Links without it predate version 2; the app
says their palettes differ from the originals.

## 5. Which characteristics affect generation

| Characteristic | Control | Effect | Status |
|---|---|---|---|
| Temperature | Yes | Field tint, hue nudge, combination filter, mixed swap | Active |
| Chroma | Yes | Relative chroma of color roles; field tint strength | Active |
| Lightness | Yes | Canvas side and tone target | Active |
| Contrast | Yes | Canvas-to-foreground distance | Active |
| Hue family | Dominant hue | Primary arc; arcs and hue-term limits for others | Active |
| Hue diversity | Yes | Hue count (1–3); a pinned Limited or Diverse skips one-hue harmonies and "None" accents when the profile allows others | Active; capped by narrow hue families (reported) |
| Hue harmony | Profile | Hue offsets or family choice | Active; bent by narrow families (reported) |
| Neutral dominance | Profile | Neutral roles, colored surface or canvas | Active, weights assumed |
| Accent strategy | Profile | Chroma distribution, sharing, accent lightness | Active, measured approximately |
| Treatment (internal) | Profile | Placement window | Active, not user-facing |

## 6. Evidence (from `evaluation.md`; not visual proof)

- **A. Compliance.** v2 meets its own definitions for chroma,
  lightness, contrast and hue family in 99–100% of candidates. These
  are largely tautological. Measured the same way, v1 palettes against
  v2 palettes:

  | Characteristic | v1 | v2 |
  |---|---|---|
  | Neutral dominance | 63% | 85% |
  | Hue diversity | 82% | 97% |
  | Lightness | 94% | 100% |
  | Hue harmony | 89% | 91% |
  | Accent strategy (approximate) | 51% | 63% |
  | Temperature | 84% | 82% |

- **Quality diagnostics.**
  - Neutral mid-gray canvases: 20% of v1 palettes, 0% of v2.
  - Light-hue shades: 165 in v1, 92 in v2. In v2 they occur only under
    deep and earthy treatments; there are none under clear or muted.
- **B. Reference alignment: unchanged.** A palette's own reference is
  among the three nearest of the 28 for 43% of palettes in both
  versions (rank 1: 17% → 18%; chance 4%). Most confusions fall outside
  the palette's family and overlap group.
- **C. Variation.** Role-aware in-set diversity is at or above what
  independent sampling gives for every aesthetic (ratio 1.0–4.3). By
  the v1 nearest-color metric, near-identical pairs rose from 19% to
  34%. Part of that is the metric itself: it scores light-canvas and
  dark-canvas inversions (Bold, Cyberpunk, Neo-Brutalist) as identical.
  Part is real: restrained aesthetics (Minimalist, Scandinavian, Calm,
  Clinical, Fresh) lost v1's accidental variety and are now narrow by
  design. Their color roles still differ by about 0.09–0.12 OKLab
  between candidates.
- **D. Visual fidelity: unverified.** No human review has occurred.

## 7. Limitations and open questions

- Composition weights, treatment windows, tone targets and neutrality
  thresholds are assumptions. The gallery exists to test them.
- Yellow at moderate relative chroma reads as beige or khaki even when
  light (one Playful accent was khaki). This is not a shade, so the
  muddiness diagnostic does not catch it. Human review should judge
  whether it matters.
- Reference alignment did not improve. Either the generator explores
  regions the four-color references do not represent, or recognizable
  identity depends on features the model does not encode. Only human
  review can tell which.
- Temperature "mixed" remains hard to produce and measure, for example
  in Pastel and Pop.
- Several harmonies are bent by narrow hue families (Mid-Century
  triadic within orange, yellow and green), and the generator reports
  it.
- Chroma boundaries are unchanged (review decision 7). References still
  read one level higher than several profiles.

## 8. Suggested next steps

1. Collect blind reviews and add per-version summaries to section D.
2. Use the reviews to test the muddiness criterion, the variation
   thresholds and the chroma-calibration hypothesis.
3. Consider a hue-dependent muted limit for yellows (beige and khaki),
   if reviewers flag it.
4. Resolve remaining source contradictions in the characteristics file
   with the catalog's authors.
