# Visual evaluation

Automated checks (evaluation categories A–C) cannot show that a palette
looks like its aesthetic. This document describes the human review that
can. **No human review has been recorded yet, so visual fidelity is
unverified.**

## The gallery

`npm run gallery` writes `docs/review/gallery.html`, a single
self-contained file with no network access. Open it in a browser
directly, or through `npm run dev` at `/docs/review/gallery.html`.

- **Content:** 112 blind candidate sets: 28 aesthetics × 2 seeds
  (`eval-1`, `eval-2`) × versions 2 (frozen snapshot) and 3 (current),
  plus 56 version-1 sets in the labeled comparison only. Each set has
  four candidates shown as an abstract composition (canvas, surface panel, foreground text
  lines, primary and secondary marks, accent dot) plus a strip of the
  distinct colors with hex values.
- **Version 1** palettes come from the frozen baseline snapshot. Their
  roles are mapped to the v2 layout (ground → canvas, support → surface,
  anchor → foreground), so the comparison is approximate.

### Modes

1. **Blind review.** Sets appear in a fixed shuffled order under codes
   (S001–S112). Names, profiles and versions are hidden. For each set,
   record:
   - which aesthetic it is (a guess from the 28)
   - color harmony, visual appeal, and variation between the four
     candidates (1–5)
   - unintended muddiness (yes/no)
   - notes
2. **Labeled.** Each aesthetic with its description, reference palette,
   source profile, treatment and any generation-profile corrections,
   followed by the v2 sets.
3. **Labeled with v1.** The same, with v1 sets beside v2 for the same
   seed.

Do the blind pass before looking at labeled modes. Once a reviewer has
seen the labels, their guesses are no longer blind.

## Recording results

1. Enter reviewer initials and rate sets in blind mode. Partial reviews
   are useful: rating at least one set per aesthetic is a reasonable
   first pass.
2. Choose **Export ratings**. The file has the reviewer, a timestamp
   and, per rated set, the code, the hidden aesthetic and version, the
   seed, and the ratings. Import it later to continue.
3. Save the file in `docs/review/ratings/` (one file per reviewer and
   session).
4. Run `npm run evaluate`. Section D of `docs/evaluation.md` then
   summarizes exact and same-family guesses and mean ratings. Splitting
   the results by version is the next step to add once ratings exist.

## What the ratings can and cannot show

- **Recognizability** is best read from blind guesses at the family and
  overlap-group level. The source itself says several aesthetics
  overlap (Scandinavian, Japandi and Understated, for example), so exact
  identification is a high bar.
- **Version comparison:** blind ratings for v1 and v2 sets of the same
  seeds give a direct, if small, comparison.
- **Muddiness flags** can test the automated "light-hue shade"
  diagnostic. If reviewers flag palettes the diagnostic misses, or the
  reverse, the diagnostic needs revising.
- **Distinctiveness ratings** are the evidence needed before any
  variation threshold becomes a quality gate (review decision 4).
- **Chroma recalibration** (whether profiles understate saturation; see
  the taxonomy audit) should wait for reviewers' judgments on the
  labeled mode.

## Limitations

- One or two reviewers are not a population. Treat early results as
  qualitative evidence.
- Screen, ambient light and color-vision differences affect judgments.
  Record the display in the notes when practical.
- The composition preview is abstract. A palette may read differently
  in a real interface.
- The gallery covers two seeds per aesthetic. Rare failures may not
  appear.
