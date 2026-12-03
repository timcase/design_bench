// Builds one project: reads the palette, borders and elevation, checks
// what can be checked, and writes dist/<name>/.

import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { contrast, mix, scrimPercent } from './contrast.ts';
import { imageryCss, tokensCss } from './css.ts';
import { edgeMode } from './imagery.ts';
import { readDepth, readLines } from './inputs.ts';
import { darkestBrand, type Palette, readPalette } from './palette.ts';
import { grainSvg, patternSvg } from './patterns.ts';
import { type Project, ProjectError, TREATMENT_PATH } from './project.ts';

export interface BuildOptions {
  distDir: URL;
  paletteDir: URL;
  bordersDir: URL;
  elevationDir: URL;
}

/** Share of the text colour the pattern's lines are drawn in. */
export const PATTERN_INK = 0.12;

function treatmentColours(project: Project, palette: Palette) {
  const names = palette.brand.map((b) => b.name);
  for (const c of project.treatmentColours) {
    if (!names.includes(c)) {
      throw new ProjectError(
        `"${c}" is not a brand colour in the ${project.name} palette ` +
          `(${names.join(', ')})`,
        TREATMENT_PATH,
      );
    }
  }
  const [a, b] = project.treatmentColours;
  if (project.treatment === 'tinted') {
    return { tint: a ?? palette.primary, duotone: null };
  }
  if (project.treatment === 'duotone') {
    return {
      tint: null,
      duotone: {
        dark: a ?? darkestBrand(palette),
        light: b ?? palette.primary,
      },
    };
  }
  return { tint: null, duotone: null };
}

/** Text on a pattern must pass against its lines in both modes. */
function checkPatternInk(palette: Palette, name: string) {
  for (const mode of ['light', 'dark'] as const) {
    const text = palette.resolve('--text', mode);
    const page = palette.resolve('--background', mode);
    const ink = mix(page, text, PATTERN_INK);
    const ratio = contrast(text, ink);
    if (ratio < 4.5) {
      throw new Error(
        `${name}: text on the pattern's lines is ${ratio.toFixed(2)}:1 ` +
          `in ${mode} mode; it needs 4.5:1`,
      );
    }
  }
}

export function buildProject(project: Project, opts: BuildOptions) {
  const palette = readPalette(project.name, opts.paletteDir);
  const { lines, outline } = readLines(project.name, opts.bordersDir);
  const depth = readDepth(project.name, opts.elevationDir);
  const { tint, duotone } = treatmentColours(project, palette);
  const abstract = project.mediums.includes('abstract');
  const tile = abstract && project.pattern !== 'gradient';
  if (abstract) checkPatternInk(palette, project.name);

  const scrim = scrimPercent(
    palette.resolve('--color-white', 'light'),
    palette.resolve('--color-black', 'light'),
  );
  const edge = edgeMode(lines, depth);
  const dir = new URL(`${project.name}/`, opts.distDir);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    new URL('tokens.css', dir),
    tokensCss({
      project,
      edge,
      tint,
      duotone,
      gradient:
        abstract && project.pattern === 'gradient'
          ? { a: palette.primary, b: darkestBrand(palette) }
          : null,
      scrimPercent: scrim,
      hasPattern: tile,
    }),
  );
  writeFileSync(new URL('imagery.css', dir), imageryCss());
  if (tile) {
    const kind = project.pattern as 'grid' | 'dots' | 'contour';
    writeFileSync(new URL('pattern.svg', dir), patternSvg(kind, outline));
  }
  if (project.grain) writeFileSync(new URL('grain.svg', dir), grainSvg());
  return { edge, lines, depth, tint, duotone, scrim, warnings: [] };
}
