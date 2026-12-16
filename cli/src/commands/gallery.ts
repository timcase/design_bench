import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export interface Site { name: string; title: string; thumb: boolean }

/** Subfolders of dir that hold a built site (dist/index.html), sorted
 * by name; dot-folders and node_modules are skipped. */
export function findSites(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.')
      && e.name !== 'node_modules'
      && fs.existsSync(path.join(dir, e.name, 'dist', 'index.html')))
    .map((e) => e.name)
    .sort();
}

export function titleOf(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]!));

const href = (name: string) => encodeURIComponent(name);

function card(site: Site): string {
  const t = escape(site.title);
  const h = escape(href(site.name));
  const img = site.thumb
    ? `<img class="thumb" src="thumbnails/${h}.webp" alt="${t} home page"`
      + ' loading="lazy" width="720" height="450">'
    : '<div class="thumb" aria-hidden="true"></div>';
  return [
    '      <li class="card">',
    `        ${img}`,
    '        <div class="body">',
    `          <h2><a class="site" href="${h}/">${t}</a></h2>`,
    `          <a class="system" href="${h}/system/">System</a>`,
    '        </div>',
    '      </li>',
  ].join('\n');
}

export function renderIndex(sites: Site[]): string {
  const tpl = fs.readFileSync(
    new URL('../../templates/gallery.html', import.meta.url), 'utf8');
  return tpl.replace('<!-- cards -->', sites.map(card).join('\n'));
}

export function vercelConfig(names: string[]): string {
  return JSON.stringify({
    trailingSlash: true,
    // A rewrite to a folder isn't given its index.html, so folders
    // (with trailingSlash, every path ending in /) get their own rules.
    rewrites: names.flatMap((n) => [
      { source: `/${n}/`, destination: `/${n}/dist/index.html` },
      { source: `/${n}/:path+/`,
        destination: `/${n}/dist/:path+/index.html` },
      { source: `/${n}/:path*`, destination: `/${n}/dist/:path*` },
    ]),
  }, null, 2) + '\n';
}

export function vercelIgnore(names: string[]): string {
  const lines = [
    '# Written by design-bench gallery; regenerated on every run.',
    '/*', '!/index.html', '!/vercel.json', '!/thumbnails',
  ];
  for (const n of names) lines.push(`!/${n}`, `/${n}/*`, `!/${n}/dist`);
  return lines.join('\n') + '\n';
}

function onPath(cmd: string): string | undefined {
  for (const d of (process.env.PATH ?? '').split(path.delimiter)) {
    const p = path.join(d, cmd);
    try {
      fs.accessSync(p, fs.constants.X_OK);
      return p;
    } catch { /* keep looking */ }
  }
  return undefined;
}

function findChrome(): string | undefined {
  if (process.env.CHROME) return process.env.CHROME;
  for (const c of ['google-chrome', 'chromium', 'chromium-browser']) {
    const p = onPath(c);
    if (p) return p;
  }
  return undefined;
}

/** Screenshots <dir>/<name>/dist/index.html into
 * <dir>/thumbnails/<name>.webp. Throws on failure. */
function shoot(chrome: string, dir: string, name: string): void {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-gallery-'));
  try {
    const png = path.join(tmp, 'shot.png');
    const page = pathToFileURL(path.join(dir, name, 'dist', 'index.html'));
    execFileSync(chrome, [
      '--headless', '--hide-scrollbars', '--disable-gpu',
      '--window-size=1440,900', '--virtual-time-budget=3000',
      `--user-data-dir=${path.join(tmp, 'profile')}`,
      `--screenshot=${png}`, page.href,
    ], { stdio: 'ignore', timeout: 60_000 });
    if (!fs.existsSync(png)) throw new Error('no screenshot written');
    execFileSync('magick', [png, '-resize', '720x', '-strip',
      '-quality', '80', path.join(dir, 'thumbnails', `${name}.webp`)],
    { stdio: 'inherit' });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

/** design-bench gallery [dir] [--no-thumbs]: writes an index.html
 * linking every built site under dir, with thumbnails, plus the
 * vercel.json and .vercelignore to deploy dir as one site. */
export async function gallery(args: string[]): Promise<number> {
  const noThumbs = args.includes('--no-thumbs');
  const dir = path.resolve(args.find((a) => !a.startsWith('--')) ?? '.');
  const names = findSites(dir);
  if (!names.length) {
    console.error(`no <folder>/dist/index.html in ${dir}; `
      + 'run npm run build in each project first');
    return 1;
  }

  const thumbs = path.join(dir, 'thumbnails');
  fs.mkdirSync(thumbs, { recursive: true });
  for (const f of fs.readdirSync(thumbs)) {
    if (f.endsWith('.webp') && !names.includes(f.slice(0, -5))) {
      fs.rmSync(path.join(thumbs, f));
    }
  }

  const chrome = noThumbs ? undefined : findChrome();
  const canShoot = chrome !== undefined && onPath('magick') !== undefined;
  if (!noThumbs && !canShoot) {
    console.warn('thumbnails need Chrome (or $CHROME) and ImageMagick '
      + '(magick) on the path; cards get placeholders');
  }
  const sites: Site[] = [];
  for (const name of names) {
    const webp = path.join(thumbs, `${name}.webp`);
    if (canShoot) {
      try {
        shoot(chrome!, dir, name);
        console.log(`thumbnails/${name}.webp`);
      } catch (e) {
        console.warn(`${name}: screenshot failed: `
          + (e as Error).message);
      }
    }
    sites.push({ name, title: titleOf(name), thumb: fs.existsSync(webp) });
  }

  fs.writeFileSync(path.join(dir, 'index.html'), renderIndex(sites));
  fs.writeFileSync(path.join(dir, 'vercel.json'), vercelConfig(names));
  fs.writeFileSync(path.join(dir, '.vercelignore'), vercelIgnore(names));
  console.log(`index.html, vercel.json, .vercelignore: `
    + `${names.length} site${names.length === 1 ? '' : 's'}`);
  return 0;
}
