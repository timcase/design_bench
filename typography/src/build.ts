// Builds one project into dist/<name>/: CSS, specimen pages and the
// self-hosted font files, subset to Latin and converted to woff2.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import subsetFont from 'subset-font';
import {
  emitBaseCss,
  emitFontsCss,
  emitSemanticCss,
  emitTokensCss,
  fontFileName,
  italicWeights,
} from './css.ts';
import { readFacts, type FontFacts } from './fonts.ts';
import { renderBlog, renderDashboard, renderReference } from './pages.ts';
import type { Project } from './project.ts';
import { resolveSystem, type FaceSystem, type System } from './system.ts';

export interface BuildOptions {
  cacheDir: URL;
  distDir: URL;
  paletteDir: URL;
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

export async function buildProject(
  p: Project,
  opts: BuildOptions,
): Promise<{ system: System; warnings: string[] }> {
  const families = p.monospace ? [...p.faces, p.monospace] : p.faces;
  const facts = new Map<string, FontFacts>();
  for (const family of families) {
    facts.set(family, await readFacts(family, opts.cacheDir));
  }
  const system = resolveSystem(p, facts);

  if (p.palette) {
    const css = new URL(`${p.palette}/semantic.css`, opts.paletteDir);
    if (!existsSync(css)) {
      throw new Error(
        `palette "${p.palette}" is not built. Run npm run build in ` +
          '../color_palettes first.',
      );
    }
  }

  const out = new URL(`${p.name}/`, opts.distDir);
  const fonts = new URL('fonts/', out);
  mkdirSync(fonts, { recursive: true });
  for (const face of system.faces) await writeFonts(face, fonts);

  const files: Record<string, string> = {
    'fonts.css': emitFontsCss(system),
    'tokens.css': emitTokensCss(system),
    'semantic.css': emitSemanticCss(system),
    'base.css': emitBaseCss(system),
    'reference.html': renderReference(system),
    'blog.html': renderBlog(system),
    'dashboard.html': renderDashboard(system),
  };
  for (const [name, text] of Object.entries(files)) {
    writeFileSync(new URL(name, out), text);
  }
  return { system, warnings: system.warnings };
}
