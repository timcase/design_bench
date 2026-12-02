# Phase 1: analysis of palette quality

Status: analysis only. No generator code was changed. Baseline preserved
in `docs/baseline/` (`v1-evaluation.md`, `v1-palettes.json` with all
1,344 palettes; regenerate the snapshot with
`npx vite-node scripts/snapshot.ts -- <label>`).

## Baseline reproduction

`npm run evaluate` on the unchanged code reproduces the reported baseline
exactly: 28 aesthetics × 12 seeds × 4 candidates = 1,344 palettes;
chroma, lightness, contrast, hue family and neutral dominance 100%; hue
harmony 96%; temperature 81%; hue diversity 77%; 19% of candidate pairs
below 0.06 OKLab distance; 109 reference-palette mismatches. All 42
tests pass.

## Why the 100% scores prove little

The generator and the evaluator share these assumptions, so agreement
between them is close to guaranteed:

| Metric | Generator does | Evaluator checks | Consequence |
|---|---|---|---|
| Neutral dominance | Fixes the number of neutral swatches | Counts neutral swatches with the same threshold | Tautological |
| Lightness | Sets the ground from a lightness table | Reads the ground role and classifies with matching boundaries | Tautological |
| Contrast | Sets ground-to-anchor ΔL | Measures max–min L, which is ground-to-anchor by construction | Tautological |
| Chroma | Samples inside the classification ranges (inset) | Same ranges; gamut mapping only lowers chroma | Nearly tautological |
| Hue family | Projects hues into the same arcs | Same arcs, ±15° tolerance | Nearly tautological |
| Hue harmony | Geometric offsets | Generous equivalence table ("mixed" matches almost anything) | Inflated |
| Temperature | Same warmth function and poles | Same function | Shared, but still fails where profiles conflict |

Only independent checks can show quality: the reference palettes, a
nearest-reference test, and human review.

## Confirmed defects

Each is reproduced from the baseline snapshot with a stated mechanism.

1. **Mid-gray grounds.** "Medium" lightness is generated as a medium
   *ground*: a neutral at L 0.60–0.74. Frequency in baseline: Industrial
   and Mid-Century 100%; Japandi, Heritage, Earthy, Warm, Understated,
   Romantic and Vintage Print 50%. Of the reference palettes whose
   profile includes "Medium", every one except Mid-Century contains a
   near-white (L ≥ 0.88) or near-black color. The references treat
   medium as the tone of the colors, not the background.
2. **Olive and mud from forced shades.** Chromatic lightness is chosen
   from a slot independent of hue, then pulled partway to the cusp. On a
   light ground the interior stops below about L 0.89, so a yellow
   (cusp L 0.97) is forced into its dark-shade region, where it reads as
   olive. Rate of dark shades of high-cusp hues (yellow, yellow-green,
   orange) among chromatic swatches: Bold 22%, Swiss 9% (`#A0A505`),
   Understated 29%, Mid-Century 28%, Art Deco 17%, Luxury 14%. Only one
   reference color in 112 falls in this region (Mid-Century's avocado
   `#737D54`), where it is intended.
3. **Repeated settings in candidate sets.** Each profile-driven
   characteristic rotates on its own cycle. When every characteristic
   accepts one or two values, candidates 1 and 3 (and 2 and 4) receive
   identical settings. Among near-identical pairs, identical settings
   account for Corporate 13/14, Earthy 22/22 and Understated 15/15.
4. **"Limited" diversity read as exactly two hues.** This cannot be
   satisfied inside a single hue family (Corporate is blue only, and so
   is its reference). It accounts for 216 of 312 hue-diversity misses.
5. **Swatch counting for neutral dominance.** A list of swatches says
   nothing about area. Tinted dark neutrals such as navy `#142C48` and
   slate count as chromatic, so 20 of 28 reference palettes "fail"
   their own neutral-dominance value.

## Causes of the 81% temperature rate (257 misses)

| Cause | Misses | Kind |
|---|---|---|
| "Mixed" requested, but every listed hue family is warm or neutral (Bold 48, Neo-Brutalist 40, Heritage 7, Art Deco 4) | 99 | Profile contradiction |
| "Mixed" with both sides available, measured as one side or neutral (Cyberpunk, Pastel, Pop, Playful, Fresh, Luxury, Moody, Iridescent) | about 140 | Definition and measurement: "mixed" is judged by area balance, which a large neutral ground dominates |
| "Neutral" requested, warm accents dominate (Swiss) | 11 | Definition: the profile's temperature describes the neutral field; the accents are separate |
| Single-side misses | 7 | Generation noise |

## Causes of the 77% hue-diversity rate (312 misses)

| Cause | Misses | Kind |
|---|---|---|
| Hues collapse within 20° after fitting to one family ("Limited" = exactly two) | 216 | Definition |
| Harmony "Monochromatic" contradicts diversity "Limited" (Industrial 48, Understated 24) | 72 | Profile contradiction (resolved if "Limited" means one to two) |
| Neutral dominance leaves two colored slots for a "Diverse" profile (Cyberpunk) | 24 | Composition model |

## Near-identical variations

Close pairs concentrate where the profile allows few combinations:
Minimalist (2 combinations, 64% close), Scandinavian (4, 71%),
Industrial (4, 58%), Calm (8, 63%), Clinical (8, 44%), Fresh (12, 60%).
Three causes:

- the repeated-settings defect above
- low-chroma palettes, where only lightness steps and a faint tint can
  vary
- a distance metric (mean nearest-swatch OKLab) that ignores roles: a
  palette whose ground and accent trade places scores as identical

## Reference palettes: what the revised definitions explain

Prototype measurements, applied to the 28 reference palettes only (no
generator involvement):

| Change | Mismatches before | After |
|---|---|---|
| Lightness measured on the colors' tone; canvas measured separately | 15–16 | 3 |
| Neutral dominance from usage-weighted roles with a contextual tinted-neutral rule | 20 | 11 |
| Contrast as canvas-to-foreground | 12 | 12 |
| Contrast as canvas-to-colors ("field" contrast) | 12 | 17 (rejected) |

The lightness result strongly supports separating canvas from tone. The
neutral-dominance result is a partial improvement: four swatches are
too few to show usage. Field contrast was tested and rejected. Pop,
Playful, Mid-Century and Fresh describe contrast that comes from hue and
chroma, which a lightness measure cannot capture.

## Hypotheses (not yet confirmed)

- **Chroma boundaries may be one level too low.** All 10 chroma
  mismatches in the references measure one level *higher* than the
  profile (for example, Mid-Century "Medium" measures High). Either the
  boundaries are too low or the profiles understate saturation. This
  needs human review before recalibration, because recalibrating changes
  every palette.
- **Hue-family boundaries are perceptually soft.** Around 225°, muted
  colors read as blue-gray and vivid ones as cyan. Burgundy (14°) and
  wine (354°) read as red, not pink. Hard arcs misname them. Fuzzy
  membership should help; the effect is unmeasured.
- **The visual muddiness criterion** (a dark shade of a hue whose cusp
  is light) matches the examples above. It has not been validated by a
  human reviewer.
