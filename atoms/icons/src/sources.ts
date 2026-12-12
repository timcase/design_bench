// Reads icons from where each family lives: the @iconify-json packages
// (downloaded once into the shared cache folder), a Font Awesome Pro download,
// or the Streamline download's zips. Shared by the bench and the build.

import { execFileSync } from 'node:child_process';
import {
  existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cacheDir } from '../../../core/src/project.ts';
import type { Family, Style } from './families.ts';

// [width, height, body]: the body goes inside
// <svg viewBox="0 0 width height" fill="currentColor">.
export type Icon = [number, number, string];

export interface SourceDirs {
  cache: string;
  fontAwesome: string;
  streamline: string;
}

const ASSETS = join(homedir(), 'nas/varied/assets');

/** Where the icons live. FA_PRO_DIR and STREAMLINE_DIR override. */
export function defaultDirs(): SourceDirs {
  return {
    cache: fileURLToPath(cacheDir('icons')),
    fontAwesome: process.env.FA_PRO_DIR ??
      join(ASSETS, 'fontawesome/fontawesome-pro-6.5.1-web/svgs'),
    streamline: process.env.STREAMLINE_DIR ??
      join(ASSETS, 'streamline_icons'),
  };
}

interface IconifyData {
  width?: number;
  height?: number;
  icons: Record<string, { body: string; width?: number; height?: number }>;
  aliases?: Record<string, {
    parent: string; width?: number; height?: number;
    hFlip?: boolean; vFlip?: boolean; rotate?: number;
  }>;
}

export class Sources {
  dirs: SourceDirs;
  #sets = new Map<string, IconifyData>();
  #streamline: Map<string, Map<string, [string, string]>> | null = null;

  constructor(dirs: SourceDirs) {
    this.dirs = dirs;
  }

  /** Whether a family's files are here. Open families always are. */
  available(family: Family): boolean {
    if (family.source.kind === 'font-awesome') {
      return existsSync(this.dirs.fontAwesome);
    }
    if (family.source.kind === 'streamline-download') {
      return existsSync(this.dirs.streamline);
    }
    return true;
  }

  /** The family's icon for a base name in one style, or null. */
  async lookup(family: Family, style: Style, base: string) {
    for (const n of style.names(base)) {
      let icon: Icon | null;
      if (family.source.kind === 'iconify') {
        const set = await this.iconify(style.prefix ?? family.source.prefix);
        icon = fromIconify(set, n);
      } else if (family.source.kind === 'font-awesome') {
        const file = join(this.dirs.fontAwesome, style.dir!, `${n}.svg`);
        icon = existsSync(file) ? fromFile(readFileSync(file, 'utf8')) : null;
      } else {
        icon = this.#fromStreamline(style.dir!, n);
      }
      if (icon) return icon;
    }
    return null;
  }

  async iconify(prefix: string): Promise<IconifyData> {
    const hit = this.#sets.get(prefix);
    if (hit) return hit;
    const file = join(this.dirs.cache, `${prefix}.json`);
    if (!existsSync(file)) {
      const url = `https://cdn.jsdelivr.net/npm/@iconify-json/${prefix}` +
        '/icons.json';
      console.log(`downloading ${url}`);
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${url}: ${res.status}`);
      mkdirSync(this.dirs.cache, { recursive: true });
      writeFileSync(file, await res.text());
    }
    const data = JSON.parse(readFileSync(file, 'utf8')) as IconifyData;
    this.#sets.set(prefix, data);
    return data;
  }

  // The Streamline download: zips named by weight, with a download
  // number added to each file name ("alarm-bell-44.svg").
  #fromStreamline(weight: string, name: string): Icon | null {
    const hit = this.#streamlineIndex().get(weight)?.get(name);
    if (!hit) return null;
    const svg = execFileSync('unzip', ['-p', hit[0], hit[1]],
      { encoding: 'utf8' });
    return fromFile(svg);
  }

  #streamlineIndex() {
    if (this.#streamline) return this.#streamline;
    const index = new Map<string, Map<string, [string, string]>>();
    this.#streamline = index;
    if (!existsSync(this.dirs.streamline)) return index;
    const zips = readdirSync(this.dirs.streamline)
      .filter((f) => f.endsWith('.zip'));
    for (const zip of zips) {
      const weight = zip.match(/streamline-(light|regular|bold)--/)?.[1];
      if (!weight) continue;
      const path = join(this.dirs.streamline, zip);
      const list = execFileSync('unzip', ['-Z1', path], { encoding: 'utf8' });
      const byName = index.get(weight) ?? new Map();
      index.set(weight, byName);
      for (const entry of list.split('\n')) {
        if (!entry.endsWith('.svg')) continue;
        const file = entry.split('/').pop()!.replace(/\.svg$/, '');
        for (const key of [file.replace(/-\d+$/, ''), file]) {
          if (!byName.has(key)) byName.set(key, [path, entry]);
        }
      }
    }
    return index;
  }
}

export function fromIconify(data: IconifyData, name: string): Icon | null {
  let flipH = false;
  let flipV = false;
  let rotate = 0;
  let size: { width?: number; height?: number } = {};
  for (let n = name, hops = 0; hops < 10; hops++) {
    const icon = data.icons[n];
    if (icon) {
      const w = size.width ?? icon.width ?? data.width ?? 16;
      const h = size.height ?? icon.height ?? data.height ?? 16;
      return [w, h, transform(icon.body, w, h, flipH, flipV, rotate)];
    }
    const alias = data.aliases?.[n];
    if (!alias) return null;
    flipH = flipH !== Boolean(alias.hFlip);
    flipV = flipV !== Boolean(alias.vFlip);
    rotate = (rotate + (alias.rotate ?? 0)) % 4;
    size = { width: size.width ?? alias.width,
      height: size.height ?? alias.height };
    n = alias.parent;
  }
  return null;
}

function transform(body: string, w: number, h: number, flipH: boolean,
  flipV: boolean, rotate: number): string {
  const t: string[] = [];
  if (rotate) t.push(`rotate(${rotate * 90} ${w / 2} ${h / 2})`);
  if (flipH) t.push(`translate(${w} 0) scale(-1 1)`);
  if (flipV) t.push(`translate(0 ${h}) scale(1 -1)`);
  return t.length ? `<g transform="${t.join(' ')}">${body}</g>` : body;
}

/** A whole SVG file as an Icon, keeping the root's drawing attributes
 * (stroke-width and the like) on a <g>. */
export function fromFile(svg: string): Icon | null {
  const m = svg.match(/<svg([^>]*)>([\s\S]*)<\/svg>/);
  if (!m) return null;
  const [, attrs, inner] = m;
  const vb = attrs.match(/viewBox="([^"]+)"/)?.[1].split(/[\s,]+/);
  if (!vb) return null;
  const keep = [...attrs.matchAll(/([\w:-]+)="([^"]*)"/g)]
    .filter(([, k]) => !/^(xmlns.*|viewBox|width|height|class|id)$/.test(k))
    .map(([, k, v]) => `${k}="${v}"`);
  let body = inner
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<defs><style>[^<]*<\/style><\/defs>/g, '')
    .replace(/class="fa-secondary"/g, 'opacity=".4"')
    .replace(/class="fa-primary"/g, '')
    .replace(/#000000|#000\b/gi, 'currentColor')
    .trim();
  if (keep.length) body = `<g ${keep.join(' ')}>${body}</g>`;
  return [Number(vb[2]), Number(vb[3]), body];
}

/** Whether a style's icons are drawn with lines rather than shapes. */
export function isStroked(icons: (Icon | null)[]): boolean {
  const drawn = icons.filter((i): i is Icon => i !== null);
  const stroked = drawn.filter(([, , b]) =>
    /stroke="(?!none)[^"]+"/.test(b) && /fill="none"/.test(b));
  return drawn.length > 0 && stroked.length / drawn.length > 0.8;
}
