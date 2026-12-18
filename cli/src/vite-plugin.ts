// The dev server's own routes and the rebuild-on-save loop. Vite
// serves the project folder; this plugin adds /system/, /preview/ and
// plain-file /site/stylesheets/, sends /system and /site to their pages, and
// turns config saves into rebuilds and browser updates.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin, ViteDevServer } from 'vite';
import {
  TOOLS, type ProjectDirs, type ToolName,
} from '../../core/src/project.ts';
import { type BuildResult, affected, runBuild, writeSystemCss }
  from './pipeline.ts';
import { DEV_PATHS, systemHtml } from './system.ts';
import { checkProject } from './upgrade.ts';
import { REGISTRY, type Tool } from './tools.ts';

const DEBOUNCE_MS = 100;
const SYSTEM_PAGE = '/system/index.html';
const SHEETS = '/site/stylesheets/';

/** What /site/ shows until the project has a site/index.html. */
const NO_SITE = `<!doctype html><meta charset="utf-8">
<title>No starter page yet</title>
<body style="font: 16px/1.5 system-ui, sans-serif; margin: 3rem">
<h1>No starter page yet</h1>
<p>/site/ serves <code>site/index.html</code> from your project folder,
and there isn't one. Create it, and link the system with
<code>&lt;link rel="stylesheet" href="stylesheets/system.css"&gt;</code>.
This page then reloads it as you save.</p>
<p>Meanwhile, <a href="/system/">the system page</a> shows everything.</p>
`;

const TYPES: Record<string, string> = {
  '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.json': 'application/json',
  '.html': 'text/html', '.txt': 'text/plain',
  '.yaml': 'text/plain',
};

/** A thrown value as text: tools may throw things that aren't Errors. */
export function errorText(e: unknown): string {
  const m = (e as { message?: unknown } | null)?.message;
  return typeof m === 'string' ? m : String(e);
}

/** The tool a config/<tool>.yaml path belongs to, if any. */
function toolOf(configDir: string, file: string): ToolName | undefined {
  if (path.dirname(file) !== configDir || !file.endsWith('.yaml')) {
    return undefined;
  }
  const name = path.basename(file, '.yaml');
  return (TOOLS as readonly string[]).includes(name)
    ? name as ToolName : undefined;
}

/** Whether a path is a font file under the project's fonts/ folder,
 * which typography reads. */
function isProjectFont(fontsDir: string, file: string): boolean {
  return file.startsWith(fontsDir + path.sep)
    && /\.(ttf|otf|woff2?)$/i.test(file);
}

export function designBench(dirs: ProjectDirs): Plugin {
  const sheetsDir = fileURLToPath(dirs.stylesheetsDir);
  const siteIndex = fileURLToPath(new URL('site/index.html', dirs.root));
  let project: ProjectWatch | undefined;

  return {
    name: 'design-bench',
    async configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://x');
        const p = decodeURIComponent(url.pathname);
        try {
          if (p === '/system' || p === '/site'
            || p === '/site/system') {
            res.writeHead(302, { Location: p + '/' + url.search });
            return res.end();
          }
          if (p === '/system/' || p === SYSTEM_PAGE
            || p === '/site/system/'
            || p === '/site/system/index.html') {
            const html = await server.transformIndexHtml(
              '/system/', systemHtml(dirs, DEV_PATHS(dirs)), req.originalUrl);
            res.writeHead(200, {
              'Content-Type': 'text/html', 'Cache-Control': 'no-cache',
            });
            return res.end(html);
          }
          if (p === '/site/' && !fs.existsSync(siteIndex)) {
            res.writeHead(404, { 'Content-Type': 'text/html' });
            return res.end(NO_SITE);
          }
          if (p.startsWith('/preview/')) {
            req.url = '/.preview/' + req.url!.slice('/preview/'.length);
            return next();
          }
          if (p.startsWith(SHEETS)) {
            return serveFile(sheetsDir, p.slice(SHEETS.length), res, next,
              project?.stamp());
          }
        } catch (e) {
          return next(e);
        }
        next();
      });

      // Startup: a full build before the server listens. A failure
      // here is buffered by Vite and shown to the first page.
      const warn = () => checkProject(dirs).forEach(
        (l) => server.config.logger.warn(l));
      warn();
      project = watchProject(dirs, server);
      await project.first();
      // The tool output above can push the first warnings off screen.
      warn();
    },
  };
}

export interface ProjectWatch {
  /** Builds every tool once; never throws. */
  first(): Promise<void>;
  /** Changes whenever a build succeeds (cache-busts system.css). */
  stamp(): number;
}

export interface WatchOptions {
  /** URL path of the project folder, e.g. '/examples/corpo'. */
  prefix?: string;
  /** Always reload open pages instead of swapping CSS in place. */
  reloadAll?: boolean;
}

/** Rebuilds a project when its config/<tool>.yaml or fonts/ files
 * change and tells the browser: debounced, one build at a time, errors
 * shown in Vite's overlay. Nothing in here lets the queue reject. */
export function watchProject(
  dirs: ProjectDirs,
  server: ViteDevServer,
  opts: WatchOptions = {},
): ProjectWatch {
  const log = server.config.logger;
  const prefix = opts.prefix ?? '';
  const label = opts.prefix ? `${dirs.name}: ` : '';
  const configDir = fileURLToPath(dirs.configDir).replace(/\/$/, '');
  const fontsDir = fileURLToPath(dirs.fontsDir).replace(/\/$/, '');
  // Imports in system.css carry this, so a reloaded system.css can't
  // pick up imported sheets from the browser cache.
  let stamp = Date.now();
  // Tools whose last build failed. The overlay stays up while any
  // remain, even as other tools rebuild fine.
  const failures = new Map<ToolName, Error>();
  const payload = () => errorPayload(
    [...failures].map(([tool, error]) => ({ tool, error })), label);
  const showFailures = () => server.ws.send(payload());
  // A page that loads or reloads while something is broken sees it.
  server.ws.on('connection', (socket) => {
    if (failures.size) socket.send(JSON.stringify(payload()));
  });

  const pending = new Set<ToolName>();
  let timer: NodeJS.Timeout | undefined;
  let queue = Promise.resolve();
  const onFile = (file: string) => {
    const tool = toolOf(configDir, file)
      ?? (isProjectFont(fontsDir, file) ? 'typography' : undefined);
    if (!tool) return;
    pending.add(tool);
    clearTimeout(timer);
    timer = setTimeout(() => {
      const tools = [...pending];
      pending.clear();
      // A throw must not leave the chain rejected, or every later
      // save would be dropped.
      queue = queue.then(() => rebuild(tools)).catch((e) => {
        log.error(`design-bench: ${label}rebuild failed: ${errorText(e)}`);
      });
    }, DEBOUNCE_MS);
  };
  server.watcher.on('add', onFile);
  server.watcher.on('change', onFile);
  server.watcher.on('unlink', onFile);
  server.httpServer?.on('close', () => clearTimeout(timer));

  async function rebuild(names: ToolName[]): Promise<void> {
    const t0 = performance.now();
    const wasBroken = failures.size > 0;
    const r = await run(affected(names));
    if (r.failed.length) {
      showFailures();
      return;
    }
    const ms = Math.round(performance.now() - t0);
    log.info(`${label}rebuilt ${r.built.join(', ')} in ${ms} ms; ` +
      `${r.changed.length} files changed`, { timestamp: true });
    if (failures.size) {
      sendUpdates(server, r.changed, !!opts.reloadAll, prefix);
      showFailures();
      return;
    }
    sendUpdates(server, r.changed, wasBroken || !!opts.reloadAll, prefix);
  }

  /** Builds, prints notes and failures; never throws. */
  async function run(tools: Tool[]): Promise<BuildResult> {
    let r: BuildResult;
    try {
      r = await runBuild(dirs, tools);
      writeSystemCss(dirs);
    } catch (e) {
      r = { built: [], failed: [{ tool: tools[0].name, error: e as Error }],
        skipped: [], changed: [], notes: [] };
    }
    for (const { tool, notes } of r.notes) {
      for (const n of notes) log.info(`${label}${tool}: ${n}`);
    }
    for (const f of r.failed) {
      log.error(`${label}${f.tool}: ${errorText(f.error)}`);
    }
    for (const s of r.skipped) {
      log.warn(`${label}${s}: skipped, a tool it reads failed`);
    }
    for (const t of r.built) failures.delete(t);
    for (const f of r.failed) failures.set(f.tool, f.error);
    if (!r.failed.length) stamp = Date.now();
    return r;
  }

  return {
    stamp: () => stamp,
    async first() {
      // Saves during the first build wait their turn behind it.
      const building = run(REGISTRY);
      queue = building.then(() => {}, () => {});
      const first = await building;
      log.info(`${label}scaffolded ${first.built.length} of ` +
        `${REGISTRY.length} tools in ${dirs.name}`);
      if (failures.size) showFailures();
    },
  };
}

/** Plain-file response for a path under root; next() if it's not a
 * file. Vite would answer a fetch() of CSS with a JS module. */
export function serveFile(
  root: string,
  rel: string,
  res: import('node:http').ServerResponse,
  next: (e?: unknown) => void,
  stamp?: number,
): void {
  const file = path.join(root, rel);
  if (!file.startsWith(root) || !fs.existsSync(file)
    || !fs.statSync(file).isFile()) return next();
  let body: Buffer | string = fs.readFileSync(file);
  if (rel === 'system.css' && stamp !== undefined) {
    body = body.toString('utf8').replace(
      /@import "([^"?]+)";/g, (_, f) => `@import "${f}?v=${stamp}";`);
  }
  const type = TYPES[path.extname(file)] ?? 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': type.startsWith('text/') ? `${type}; charset=utf-8`
      : type,
    'Cache-Control': 'no-cache',
  });
  res.end(body);
}

type Failure = BuildResult['failed'][number];

/** The overlay: Vite's error payload, one message for all failures. */
function errorPayload(failed: Failure[], label = '') {
  const [first] = failed;
  return {
    type: 'error' as const,
    err: {
      message: failed.map((f) =>
        `${label}${f.tool}: ${errorText(f.error)}`)
        .join('\n'),
      stack: (first.error as Error | null)?.stack ?? '',
      plugin: 'design-bench',
      id: `config/${first.tool}.yaml`,
    },
  };
}


/** CSS swaps in place; anything else, or recovery from an error,
 * reloads every page. The system page shows config values as text,
 * so it always reloads. */
function sendUpdates(
  server: ViteDevServer,
  changed: string[],
  reloadAll: boolean,
  prefix = '',
): void {
  if (reloadAll || changed.some((f) => !f.endsWith('.css'))) {
    server.ws.send({ type: 'full-reload' });
    return;
  }
  if (changed.length) {
    const timestamp = Date.now();
    const paths = [...changed.map((f) => prefix + '/' + f.split(path.sep)
      .join('/')), prefix + SHEETS + 'system.css'];
    server.ws.send({
      type: 'update',
      updates: paths.map((p) => ({
        type: 'css-update' as const, path: p, acceptedPath: p, timestamp,
      })),
    });
  }
  server.ws.send({ type: 'full-reload', path: SYSTEM_PAGE });
}
