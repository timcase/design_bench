// The system page: one HTML shell, with the project's CSS links, name,
// paths and script filled in. The paths reach main.js through a meta
// tag, so the same page works under the dev server (root-relative) and
// deployed in dist/system/ (relative). In dev the script is served by
// the dev server from cli/system/main.js.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REPO_ROOT, type ProjectDirs } from '../../core/src/project.ts';
import { cssOrder } from './tools.ts';

const SHELL = new URL('../system/index.html', import.meta.url);

export interface SystemPaths {
  sheets: string;   // stylesheets dir, ends with '/'
  config: string;   // config dir, ends with '/'
  imagery: string;  // imagery dir, ends with '/'
  preview: string;  // preview dir, ends with '/'
  script: string;   // main.js URL
}

export const DEV_PATHS = (_dirs: ProjectDirs): SystemPaths => ({
  sheets: '/site/stylesheets/',
  config: '/config/',
  imagery: '/imagery/',
  preview: '/preview/',
  script: '/@fs' + fileURLToPath(REPO_ROOT).replace(/\/$/, '')
    + '/cli/system/main.js',
});

const escape = (s: string) => s.replace(/&/g, '&amp;')
  .replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const pretty = (s: string) => s.replace(/_/g, ' ')
  .replace(/^./, (c) => c.toUpperCase());

/** Preview pages under .preview/, like 'color/swatches.html'. */
export function previewPages(dirs: ProjectDirs): string[] {
  const root = fileURLToPath(dirs.previewDir);
  if (!fs.existsSync(root)) return [];
  const pages: string[] = [];
  for (const tool of fs.readdirSync(root).sort()) {
    const dir = path.join(root, tool);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).sort()) {
      if (f.endsWith('.html')) pages.push(`${tool}/${f}`);
    }
  }
  return pages;
}

export function systemHtml(dirs: ProjectDirs, paths: SystemPaths,
  opts: { importMap?: Record<string, string> } = {}): string {
  const links = cssOrder().map((f) =>
    `<link rel="stylesheet" href="${escape(paths.sheets + f)}">`)
    .join('\n');
  const meta = JSON.stringify({
    sheets: paths.sheets, config: paths.config,
    imagery: paths.imagery, preview: paths.preview,
  });
  const pages = previewPages(dirs);
  const previews = pages.length ? `  <section id="previews"
    class="stack-2">
    <div class="head stack-00"><p class="label-m num">13</p>
      <h2 class="headline-m">Previews</h2>
      <p class="muted">Each tool's own preview pages.</p></div>
    <ul class="stack-0">
${pages.map((p) => `      <li><a href="${escape(paths.preview + p)}">${
  escape(p)}</a></li>`).join('\n')}
    </ul>
  </section>
` : '';
  const map = opts.importMap
    ? `<script type="importmap">${
      JSON.stringify({ imports: opts.importMap }).replace(/</g, '\\u003c')
    }</script>\n` : '';
  return fs.readFileSync(SHELL, 'utf8')
    .replace('%TITLE%', () => escape(`${pretty(dirs.name)} · Design system`))
    .replace('%NAME%', () => escape(dirs.name))
    .replace('%PATHS%', () => `<meta name="design-bench-paths" content="${
      escape(meta)}">`)
    .replace('%LINKS%', () => links)
    .replace('%PREVIEWNAV%', () => pages.length
      ? '<a href="#previews">Previews</a>' : '')
    .replace('%PREVIEWS%', () => previews)
    .replace('%IMPORTMAP%', () => map)
    .replace('%SCRIPT%', () => escape(paths.script));
}
