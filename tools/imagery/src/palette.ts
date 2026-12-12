// Reads a palette from the colour tool: its brand colour names, its
// primary, and any token's colour in light or dark mode, for the
// build's checks. Components still use the CSS variables themselves.

import { readFileSync } from 'node:fs';

export type Mode = 'light' | 'dark';

export interface Palette {
  brand: { name: string; step: number }[];
  primary: string;
  resolve(token: string, mode: Mode): string;
}

/** The scale behind --primary, from its light-mode step. */
const PRIMARY = /--primary:\s*light-dark\(var\(--color-([\w-]+?)-\d+\)/;

/** Splits "a, b" at its top-level comma (inside light-dark()). */
function sides(args: string): [string, string] {
  let depth = 0;
  for (let i = 0; i < args.length; i++) {
    const c = args[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === ',' && depth === 0) {
      return [args.slice(0, i).trim(), args.slice(i + 1).trim()];
    }
  }
  throw new Error(`light-dark() needs two values: ${args}`);
}

/** The palette color built into the project folder beside configDir. */
export function readPalette(configDir: URL): Palette {
  const dist = new URL('../site/stylesheets/color/', configDir);
  let tokens: string;
  let semantic: string;
  try {
    tokens = readFileSync(new URL('tokens.css', dist), 'utf8');
    semantic = readFileSync(new URL('semantic.css', dist), 'utf8');
  } catch {
    throw new Error(
      'no palette: build color first (no site/stylesheets/color/ files)');
  }

  const values = new Map<string, string>();
  for (const css of [tokens, semantic]) {
    for (const m of css.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
      values.set(m[1], m[2].replace(/\s+/g, ' ').trim());
    }
  }

  const brandCss = tokens.slice(
    tokens.indexOf('/* brand */'),
    tokens.indexOf('/* status */'),
  );
  const brand = [
    ...brandCss.matchAll(/--color-([\w]+)-base:\s*var\(--color-\1-(\d+)\)/g),
  ].map((m) => ({ name: m[1], step: Number(m[2]) }));

  const primary = PRIMARY.exec(semantic)?.[1] ?? brand[0]?.name;

  function resolve(token: string, mode: Mode): string {
    let v = values.get(token);
    if (v === undefined) throw new Error(`palette has no ${token}`);
    for (;;) {
      const ld = /^light-dark\((.*)\)$/.exec(v);
      if (ld) {
        v = sides(ld[1])[mode === 'light' ? 0 : 1];
        continue;
      }
      const ref = /^var\((--[\w-]+)\)$/.exec(v);
      if (ref) return resolve(ref[1], mode);
      if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
      throw new Error(`can't resolve ${token} (${v}) in the palette`);
    }
  }

  return { brand, primary, resolve };
}

/** The brand colour whose base sits at the highest (darkest) step. */
export function darkestBrand(p: Palette): string {
  return p.brand.reduce((a, b) => (b.step > a.step ? b : a)).name;
}
