// Facts about a cached font family: its files, axes, OpenType features
// and the metrics fallback adjustment needs. Fonts live in
// <cache>/<slug>/ (the shared fonts cache), filled by fetch.ts.

import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fromFile } from '@capsizecss/unpack/fs';
import * as fontkit from 'fontkit';

export interface Metrics {
  unitsPerEm: number;
  ascent: number;
  descent: number;
  lineGap: number;
  xHeight: number;
  xWidthAvg: number;
}

export interface FontFacts {
  family: string;
  /** The variable file, or the regular static file. */
  upright: URL;
  italic: URL | null;
  /** Static files by weight; empty for a variable family. */
  statics: Record<number, URL>;
  axes: Record<string, { min: number; max: number }>;
  features: string[];
  metrics: Metrics;
}

export class MissingFontError extends Error {}

/** The family has no folder in the cache yet, so it can be fetched. */
export class FontNotCachedError extends MissingFontError {}

export function faceSlug(family: string): string {
  return family.toLowerCase().replace(/\s+/g, '-');
}

const FONT_FILE = /\.(ttf|otf|woff2?)$/i;

interface FileInfo {
  url: URL;
  font: fontkit.Font;
  italic: boolean;
  variable: boolean;
  weight: number;
}

function inspect(url: URL): FileInfo {
  const opened = fontkit.openSync(fileURLToPath(url));
  const font = 'fonts' in opened ? opened.fonts[0] : opened;
  const name = fileURLToPath(url);
  return {
    url,
    font,
    italic: font.italicAngle !== 0 || /italic/i.test(name),
    variable: Object.keys(font.variationAxes).length > 0,
    weight: font['OS/2'].usWeightClass,
  };
}

export async function readFacts(
  family: string,
  cacheDir: URL,
): Promise<FontFacts> {
  const dir = new URL(`${faceSlug(family)}/`, cacheDir);
  if (!existsSync(dir)) {
    throw new FontNotCachedError(
      `"${family}" is not in the font cache. ` +
        `Run: npx design-bench fetch "${family}"`,
    );
  }
  const files = readdirSync(dir)
    .filter((f) => FONT_FILE.test(f))
    .map((f) => inspect(new URL(f, dir)));
  const uprights = files.filter((f) => !f.italic);
  const variable = uprights.find((f) => f.variable);
  const regular =
    variable ??
    uprights.find((f) => f.weight === 400) ??
    uprights[0];
  if (!regular) {
    throw new MissingFontError(`no upright font file for "${family}"`);
  }
  const italics = files.filter((f) => f.italic);
  const italic =
    italics.find((f) => f.variable) ??
    italics.find((f) => f.weight === 400) ??
    italics[0];

  const statics: Record<number, URL> = {};
  if (!variable) for (const f of uprights) statics[f.weight] = f.url;

  const axes: FontFacts['axes'] = {};
  for (const [tag, a] of Object.entries(regular.font.variationAxes)) {
    if (a) axes[tag] = { min: a.min, max: a.max };
  }

  const m = await fromFile(fileURLToPath(regular.url));
  return {
    family,
    upright: regular.url,
    italic: italic?.url ?? null,
    statics,
    axes,
    features: [...regular.font.availableFeatures],
    metrics: {
      unitsPerEm: m.unitsPerEm,
      ascent: m.ascent,
      descent: m.descent,
      lineGap: m.lineGap,
      xHeight: m.xHeight,
      xWidthAvg: m.xWidthAvg,
    },
  };
}
