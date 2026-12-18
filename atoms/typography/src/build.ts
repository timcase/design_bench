// Builds one project: CSS and the self-hosted font files, subset to
// Latin and converted to woff2, into site/stylesheets/typography/, and specimen
// pages into .preview/typography/.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import subsetFont from 'subset-font';
import {
  type ProjectDirs, previewOut, toolOut,
} from '../../../core/src/project.ts';
import {
  emitBaseCss,
  emitFontsCss,
  emitSemanticCss,
  emitTokensCss,
  fontFileName,
  italicWeights,
} from './css.ts';
import { fetchFamily as downloadFamily } from './fetch.ts';
import {
  FontNotCachedError, faceSlug, readFacts, type FontFacts,
} from './fonts.ts';
import { renderBlog, renderDashboard, renderReference } from './pages.ts';
import type { Project } from './project.ts';
import { resolveSystem, type FaceSystem, type System } from './system.ts';

export interface BuildExtras {
  /** The shared fonts cache. */
  cacheDir: URL;
  /** Downloads a family into the cache; tests stub it. */
  fetchFamily?: (family: string, cacheDir: URL) => Promise<void>;
}

/** Latin, general punctuation, the euro and the trademark sign. */
const range = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i));
const LATIN = [
  ...range(0x20, 0x7e),
  ...range(0xa0, 0xff),
  ...range(0x2000, 0x206f),
  '€',
  '™',
].join('');

async function writeFonts(face: FaceSystem, dir: URL): Promise<void> {
  const f: FontFacts = face.facts;
  const variable = Object.keys(f.axes).length > 0;
  const write = async (
    source: URL,
    file: string,
    weight?: number,
  ): Promise<void> => {
    const buf = readFileSync(source);
    const out = await subsetFont(buf, LATIN, {
      targetFormat: 'woff2',
      ...(weight && variable ? { variationAxes: { wght: weight } } : {}),
    });
    writeFileSync(new URL(file, dir), out);
  };
  if (!face.static) {
    await write(f.upright, fontFileName(face, 'variable', false));
    if (f.italic) {
      await write(f.italic, fontFileName(face, 'variable', true));
    }
    return;
  }
  const italics = italicWeights(face);
  for (const w of face.weights) {
    const source = variable ? f.upright : f.statics[w];
    if (!source) throw new Error(`${face.family} has no file for ${w}`);
    await write(source, fontFileName(face, w, false), w);
    if (f.italic && italics.includes(w)) {
      await write(f.italic, fontFileName(face, w, true), w);
    }
  }
}

/** The facts of a family: from the project's fonts/<slug>/ when it has
 * one, which is never fetched; otherwise from the cache, fetching it
 * first if it isn't there. */
async function factsFor(
  family: string,
  fontsDir: URL,
  extras: BuildExtras,
): Promise<FontFacts> {
  if (existsSync(new URL(`${faceSlug(family)}/`, fontsDir))) {
    return readFacts(family, fontsDir);
  }
  const { cacheDir, fetchFamily = downloadFamily } = extras;
  try {
    return await readFacts(family, cacheDir);
  } catch (e) {
    if (!(e instanceof FontNotCachedError)) throw e;
    try {
      await fetchFamily(family, cacheDir);
    } catch (f) {
      throw new Error(
        `could not fetch "${family}" (${(f as Error).message}). ` +
          `Run: npx design-bench fetch "${family}", or put its files ` +
          `in fonts/${faceSlug(family)}/`,
      );
    }
    return readFacts(family, cacheDir);
  }
}

export async function buildProject(
  p: Project,
  dirs: ProjectDirs,
  extras: BuildExtras,
): Promise<{ system: System; warnings: string[] }> {
  const families = p.monospace ? [...p.faces, p.monospace] : p.faces;
  const facts = new Map<string, FontFacts>();
  for (const family of families) {
    facts.set(family, await factsFor(family, dirs.fontsDir, extras));
  }
  const system = resolveSystem(p, facts);

  // The project's color, when it has been built, colors the pages.
  const color = existsSync(new URL('color/semantic.css', dirs.stylesheetsDir));

  const out = toolOut(dirs, 'typography');
  const fonts = new URL('fonts/', out);
  mkdirSync(fonts, { recursive: true });
  for (const face of system.faces) await writeFonts(face, fonts);

  const css: Record<string, string> = {
    'fonts.css': emitFontsCss(system),
    'tokens.css': emitTokensCss(system),
    'semantic.css': emitSemanticCss(system),
    'base.css': emitBaseCss(system),
  };
  for (const [name, text] of Object.entries(css)) {
    writeFileSync(new URL(name, out), text);
  }
  const preview = previewOut(dirs, 'typography');
  const pages: Record<string, string> = {
    'reference.html': renderReference(system, color),
    'blog.html': renderBlog(system, color),
    'dashboard.html': renderDashboard(system, color),
  };
  for (const [name, text] of Object.entries(pages)) {
    writeFileSync(new URL(name, preview), text);
  }
  return { system, warnings: system.warnings };
}
