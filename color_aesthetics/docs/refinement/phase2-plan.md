# Phase 2: proposed refinements

Status: **approved with revisions** (review of 2026-11-10). The review
decisions below take precedence over anything later in this document.

## Review decisions

1. **Roles.** Keep the six roles, but roles may share a color, and
   palettes do not need six distinct colors. Composition weights default
   to the table in section 2 and may be overridden per aesthetic in the
   generation profile.
2. **Neutrality.** Two separate classifications:
   - *Perceptual neutrality* is intrinsic to a color: neutral, tinted
     neutral or chromatic, judged from its own chroma only.
   - *Functional neutrality* is a property of a role in a composition:
     whether that role acts as part of the neutral field.

   Neutral dominance is measured from functional neutrality.
3. **Treatment.** Clear, muted, deep and earthy are explicit
   generation-profile parameters, authored per aesthetic with a
   rationale. The generator never derives them from names or keywords.
   There is no user control yet.
4. **Variation thresholds** are diagnostics, not test gates, until
   their relationship to perceived variation is validated. Tests check
   behavior instead, for example that no two candidates share identical
   settings when alternatives exist. This replaces the v1 test gate
   (close pairs < 25%), which had already been loosened twice; its
   history is kept in `docs/baseline/`.
5. **Nearest-reference classification** is diagnostic. It reports
   confusion within families and the source's overlap groups; exact
   identification is not required.
6. **Gamut-aware placement** is tested in isolation across
   representative hues and treatments before integration. Infeasible
   combinations and their handling are documented in
   `gamut-feasibility.md`.
7. **Taxonomy.** Apply the provisional corrections in
   `taxonomy-audit.md`. Chroma boundaries stay unchanged until visual
   review supports a change.

Section 2's "one swatch each" and section 3's derived treatment are
superseded by decisions 1 and 3.

## Implementation notes (phase 3)

Implemented as planned, with these deviations, each found during
implementation:

- **Placement position** is measured from each hue's cusp, not linearly
  across the feasible band. The feasibility study showed the linear
  version still made olive under "clear". The muted window was narrowed
  to u ≥ -0.30 for the same reason.
- **Tinted-neutral threshold** lowered from C < 0.075 to C < 0.045. The
  first run classified pastels as tinted neutrals.
- **Harmony classification** gained spectral and split-complementary
  cases. "Mixed" harmony accepts any arrangement of two or more hues,
  because it is defined by family choice, not geometry.
- **Medium neutral dominance** is realized by the surface sharing the
  primary color. **Low** neutral dominance uses a colored canvas, which
  low-cusp hues cannot always hold (reported in a note).
- **Diversity reporting** gained a "colors only" distance. The
  usage-weighted distance is dominated by the canvas.
- **Combination selection** replaces independent per-characteristic
  rotation, which repeated settings (defect D3).

Results and remaining issues: `../generation.md` section 6 and
`../evaluation.md`.

Each item below names the defect it addresses (D1–D5 and the causes in
`phase1-analysis.md`).

## 1. Normalized profiles (versioned)

- New `src/data/normalizedProfiles.ts`, version `2`. Each correction
  records `{ aestheticId, characteristic, source, normalized, class,
  rationale }`. The source profiles stay verbatim.
- The generator reads normalized profiles. The detail view shows the
  source value, plus a visible note wherever a normalized value differs.
- Contents: the corrections and definition changes in
  `taxonomy-audit.md`, as approved.

## 2. Palette composition (addresses D1 and D5)

Six roles, one swatch each, with design-assumption usage weights:

| Role | Weight | Purpose |
|---|---|---|
| Canvas | 40% | Page background; light or dark extreme |
| Surface | 20% | Cards and panels; a small lightness step from the canvas |
| Foreground | 10% | Text and icons; sets canvas-to-foreground contrast |
| Primary | 15% | Main brand color |
| Secondary | 10% | Supporting color |
| Accent | 5% | Highlights and calls to action |

- **Lightness:** tone lightness (usage-weighted median of primary,
  secondary and accent) is generated and measured separately from canvas
  polarity. "Medium" no longer produces a medium canvas.
- **Contrast:** canvas-to-foreground ΔL (same tables as today).
- **Neutral dominance:** chooses which roles are functionally neutral:
  very high (canvas, surface and foreground neutral, primary muted), high
  (canvas, surface, foreground), medium (canvas, foreground), low (canvas
  only, or a colored canvas). It is measured as the usage-weighted
  neutral share, not a count.
- **Tinted neutrals:** a color is functionally neutral if it is
  perceptually gray (OKLCH C < 0.03), or muted in context: C < 0.075,
  relative chroma < 0.30, and less than 40% of the palette's most
  colorful color. Navy reads as neutral beside neon, and as a color in
  an all-muted palette.
- The candidate preview's proportion bar uses these weights. This is
  not a token system, and there are no new exports.

## 3. Generation changes

- **Gamut-aware tone placement (D2).** For each chromatic role, the
  requested relative chroma `r` defines the hue's feasible lightness band
  `[r·Lcusp, 1 − r·(1 − Lcusp)]`. Position within the band runs from
  shade (bottom) to tint (top). A *treatment* derived from the profile
  sets the allowed position:
  - "clear" (tints and pure colors) when chroma is High or above, or
    tone is Light
  - "deep" (shades allowed) when tone is Dark or Medium, or the hue
    terms include earth, brown, gold, jewel tones or navy

  No hue gets its own rule; yellow lands light under "clear" because its
  cusp is light, and olive appears only where shades are intended.
  Remaining conflicts (a yellow in a medium-tone clear palette) lower
  chroma toward mustard rather than shading toward olive.
- **Candidate selection (D3).** Enumerate the combinations of accepted
  values (profile-driven characteristics, dominant hue, canvas
  polarity). Candidate 1 uses the preferred values; candidates 2–4 are
  picked greedily to maximize difference from those already chosen, in
  seeded order. Continuous sampling and retries remain, judged by a
  role-aware distance.
- **Hue relationships.** Diversity counts hue families among
  functionally chromatic colors, using chroma-aware hue difference
  (ΔH = 2√(C₁C₂)·sin(Δh/2) together with Δh ≥ 25°). Harmony is
  classified on those clusters, with a strict equivalence table:
  - mixed: two or more clusters that are neither analogous,
    complementary nor triadic
  - monochromatic: one cluster, or none

  Monochromatic profiles never get forced hues.
- **Temperature.** Field tint and chromatic warmth are generated and
  measured separately (definition change 3). "Mixed" requires warm and
  cool hues each with at least 25% of chromatic usage. Where a profile
  cannot supply both, the generator reports it instead of forcing it.
- **Hue families.** Fuzzy membership: triangular functions centered on
  each family, so a hue near a boundary belongs to both. This replaces
  the ±15° tolerance and fixes blue-gray, teal and burgundy naming.

## 4. Evaluation (four separate reports in `evaluation.md`)

- **A. Characteristic compliance:** the revised metrics. The v1 metrics
  are reported alongside wherever they can still be computed. The
  tautological checks above are marked as such.
- **B. Reference alignment** (diagnostic, independent of generator
  rules):
  - feature distance to the reference: canvas polarity, tone lightness,
    chroma, hue-family overlap
  - nearest-reference rank: is a palette closer to its own reference
    than to the other 27? This uses a role-agnostic OKLab distance, and
    confusions are compared with the source's own "common overlaps"
    groups.
- **C. Variation diversity:** role-aware pair distances, reported
  relative to each aesthetic's own capacity. Capacity is the median
  distance between candidates from independent seeds, plus the count of
  accepted combinations. The pass criterion: in-set median ≥ 0.9 ×
  capacity, and no pair below a visibility floor of 0.025.
- **D. Visual fidelity:** `npm run gallery` writes
  `docs/review/gallery.html`. It is self-contained, uses no network, and
  runs 28 aesthetics × 2 seeds × 4 candidates. It has three modes:
  - **Labeled:** shows names, references and profiles, with v1 beside
    v2 from the baseline snapshot.
  - **Blind:** shuffled codes; the reviewer guesses the aesthetic and
    rates harmony, appeal and distinctiveness (1–5) and flags
    muddiness.
  - **Export:** saves the ratings as JSON for `docs/review/ratings/`.

  Until ratings exist, visual fidelity is reported as **unverified**.
- **Muddiness diagnostic:** the rate of dark shades of high-cusp hues,
  per aesthetic, next to the reference rate.

## 5. Tests to add

- Role assignment and usage weights.
- Canvas polarity is independent of tone lightness; regression cases
  for Industrial, Mid-Century, Japandi, Heritage, Earthy, Warm and Art
  Deco (no neutral canvas at L 0.45–0.85).
- Tinted-neutral classification, including fixed cases: navy beside
  neon is neutral, navy in a muted palette is chromatic, and pure gray
  is always neutral.
- Hue clustering, diversity and harmony on hand-built palettes,
  independent of the generator.
- Shade-treatment regression cases:
  - Playful, Swiss and Bold produce no dark shades of high-cusp hues.
  - Earthy, Mid-Century and Understated may still produce them.
- Candidate selection: no two candidates share identical resolved
  settings when the profile allows four combinations or more.
- Aesthetic-relative variation thresholds; existing thresholds are kept
  where still meaningful, and any change is logged with the original
  failure.
- Gamut safety, determinism, catalog preservation, normalized-profile
  integrity (every correction has a rationale; source unchanged), and
  URL parse and round-trip.

## 6. Reproducibility

Version 2 changes every palette for a given seed. URLs gain `gen=2`.
Links without it are v1 links.

## 7. Expected effects and risks

- Removes mid-gray canvases by construction. Tone lightness stays
  "medium" where requested.
- Should remove forced olive in clear palettes while keeping intended
  olive and mustard in Earthy and Mid-Century.
- Temperature and diversity rates will change definition; old and new
  percentages are not directly comparable and will be reported side by
  side.
- Risk: treatment rules, weights and neutral thresholds are new
  assumptions. They are documented, and the gallery exists to test them.
- Risk: six roles change the look of every palette. The v1/v2
  side-by-side view lets a reviewer judge this.
