# Response to the independent palette evaluation

Inputs: `palette_evaluation.md` and `palette_audit.csv` (the baseline,
unchanged; checksum verified after every run). Post-fix output:
`palette_audit_v3.csv` and `palette_audit_comparison.md`
(`npm run audit`). The fixes are generator version 3; URLs carry `gen=3`.

## Baseline verification

All 224 v2 rows of the CSV reproduce exactly from the version-2 code
with the same seeds and settings, so the CSV is a valid baseline. Its
counts match the report, with one exception: the CSV gives 72 v1
surface/foreground failures, while the report says 73. The CSV figures
are used below.

## Contrast failures, before and after

Same 28 aesthetics, seeds `eval-1` and `eval-2`, 4 candidates, all
controls on Profile (224 palettes per version). WCAG 2 ratio of the
foreground against canvas and against surface.

| Text contrast below 4.5:1 | v1 | v2 | v3 |
|---|---:|---:|---:|
| Canvas / foreground | 43 (19%) | 55 (25%) | **0** |
| Surface / foreground | 72 (32%) | 115 (51%) | **0** |
| Either | 72 (32%) | 115 (51%) | **0** |

This covers text on canvas and surface only. Primary, secondary and
accent carry no text in this model, and nothing here is a full
accessibility audit.

## Findings, causes and changes

| Review finding | Cause found in the code | Change | Measured result | Status |
|---|---|---|---|---|
| Fix 1: text contrast | All 55 canvas failures came from Low or Moderate contrast, which v2 mapped to small lightness gaps (0.20–0.52). 78 of 115 surface failures came from medium neutral dominance reusing the full-strength primary as the surface. | The foreground must reach 4.5:1 against **both** canvas and surface. Contrast levels became ratio bands above that floor: low 4.6–6, moderate 6–9, high 9–14, extreme ≥ 14. The source says its contrast "describes the aesthetic impression, not permission to use inaccessible text". | 0 failures (above). Contrast compliance 97%. | Fixed |
| Fix 2: aggressive chromatic canvases | Mostly colored *surfaces* (medium neutral dominance) at full primary strength. The preview's large panel makes them read as whole canvases. Colored canvases came from low neutral dominance. | New explicit field-color setting per aesthetic: **soft** by default (pale tints or deep shades near canvas lightness, relative chroma ≤ 0.35), **bold** only for Pop and Neo-Brutalist, with rationale. | Strongly colored surfaces 35 → 4; strongly colored canvases 6 → 10. Both now occur only in Pop and Neo-Brutalist. | Fixed for soft aesthetics; Pop overload remains open |
| Fix 3: soft aesthetics forced dark | v2 let "Medium" lightness pick a dark canvas, and candidate selection weighted the canvas flip highest (3), so it was the main source of variety. | A dark canvas only when lightness accepts Dark or Mixed. The other canvas side appears at most once per set of four, as an optional variant. The preferred side follows the preferred lightness. The flip weight dropped from 3 to 1.5. | Dark canvases in light-only aesthetics: 31 → 0. Japandi, Romantic, Understated, Vintage Print, Warm, Earthy, Industrial and Mid-Century are always light. | Fixed |
| Fix 4: diversity that is not just dark/light or hue rotation | As above, the canvas flip was the main lever. | Flip limited (fix 3). No new variation sources added. | 11 aesthetics now have low whole-palette variation capacity (5 before), because the shared light canvas dominates the usage-weighted distance. Distances between the color roles alone stay at 0.095–0.34 OKLab. | Partly addressed; open |
| Fix 5: real UI specimens | — | Out of scope (stage 3). The gallery's composition preview is still abstract. | — | Not done |
| Equal role colors | Primary and secondary share a color when one hue is pinned at the cusp. | None (the review notes this is not intrinsically bad). | Primary = secondary 21% → 24%; secondary = accent 2% → 3% | Unchanged |

## Per-aesthetic observations

"Fixed" means the mechanism behind the observation was removed and a
measurement confirms it. "Not verified" means a developer look at the
gallery agrees but no reviewer has judged it.

| Aesthetic | Review observation | Status |
|---|---|---|
| Scandinavian, Clinical, Calm | Weak text pairings | Fixed (0 contrast failures) |
| Japandi, Understated, Romantic, Vintage Print | Black or dark variants feel uncharacteristic | Fixed (no dark canvases) |
| Warm / Comforting | Dark and olive canvases | Dark: fixed. Olive panels are now pale tints: not verified |
| Industrial | Becomes a generic tech dashboard | Dark variants removed; character not verified |
| Earthy, Heritage, Art Deco | Muddy or heavy colored fields; weak traditional character | Colored surfaces are now soft tints: not verified |
| Pastel, Fresh, Iridescent, Cyberpunk, Synthwave | Color-filled or fluorescent full fields | Soft fields. A developer look shows pastel tints and dark night panels: not verified. Iridescence and translucency cannot be expressed with flat colors. |
| Luxury, Art Deco | Light options lose opulence | Dark is preferred; one light variant per set remains by design (lightness "Dark–mixed") |
| Pop | Saturated fields risk overload | Bold kept deliberately; open |
| Playful | Some variants verge on neon pop | Fields softened; vivid color roles unchanged; open |
| Swiss | Some combinations feel playful rather than Swiss | Not addressed |
| Corporate, High-Tech | Interchangeable with Clinical / High-Tech | Not addressed; reference alignment shows the same overlap |
| Bold | Some beige or brown palettes feel subdued | Not addressed |
| Mid-Century | Contemporary organic rather than period-specific | Not addressed |
| Minimalist, Moody, Neo-Brutalist | Suitable | No change intended |

## Side effects and remaining issues

- **Soft surfaces can be too pale to count as color.** For low-cusp
  hues (blue, violet, pink), a soft tint at light-surface lightness
  carries almost no chroma. 21 palettes report this, and neutral
  dominance then reads higher than requested (86% compliance).
- **Extreme contrast is sometimes capped** by the surface (17 palettes;
  the text still meets the floor).
- **Measured variation fell for restrained aesthetics** once canvas
  flips stopped. Whether the remaining variation is meaningful is a
  judgment for reviewers.
- **Reference alignment barely moved:** own reference among the three
  nearest 43% (v1) → 42% (v3).
- **Compliance for the other characteristics is essentially
  unchanged:** temperature 80%, hue harmony 90%, accent strategy 62%
  (approximate).
- **Definition changes:** contrast is now a text ratio, and a pale
  colored canvas or surface counts as color. Old and new compliance
  percentages for these are not directly comparable. The audit metrics
  above use one definition for all versions.

## Visual fidelity

**Still unverified.** The gallery (`npm run gallery`) now runs blind
review of v2 against v3 for the same seeds (112 sets), with v1 in the
labeled comparison. Observations marked "not verified" above should be
checked there.
