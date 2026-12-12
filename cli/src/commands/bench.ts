import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Plugin, type ViteDevServer, createServer } from 'vite';
import { REPO_ROOT, exampleProjects } from '../../../core/src/project.ts';
import { serveFile, watchProject } from '../vite-plugin.ts';
import { previewLines, startDev } from './dev.ts';

// Paths the comparison pages fetch() as text. Vite would answer those
// with JS modules, so they are served as the plain files they are.
const RAW = [
  /^\/examples\/[^/]+\/(site\/stylesheets|config)\//,
  /^\/atoms\/icons\/bench\/.+\.json$/,
];

/** The repo's comparison pages: builds every example, then rebuilds
 * the right one when its config changes. */
function benchPlugin(): Plugin {
  const repo = fileURLToPath(REPO_ROOT);
  return {
    name: 'design-bench-repo',
    async configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const p = decodeURIComponent(
          new URL(req.url ?? '/', 'http://x').pathname);
        if (!RAW.some((re) => re.test(p))) return next();
        try {
          serveFile(repo, p.slice(1), res, next);
        } catch (e) {
          next(e);
        }
      });
      for (const dirs of exampleProjects(REPO_ROOT, [])) {
        const w = watchProject(dirs, server as ViteDevServer, {
          prefix: `/examples/${dirs.name}`, reloadAll: true,
        });
        await w.first();
      }
    },
  };
}

/** Serves the repo root, every example built and watched. Resolves
 * once listening. */
export async function startBench(port = 5173): Promise<ViteDevServer> {
  const dir = fileURLToPath(REPO_ROOT);
  const server = await createServer({
    configFile: false,
    root: dir,
    appType: 'mpa',
    plugins: [benchPlugin()],
    server: {
      port,
      watch: {
        ignored: [
          path.join(dir, '**/dist/**'), path.join(dir, '**/.preview/**'),
          path.join(dir, 'examples/*/site/stylesheets/**'),
        ],
      },
    },
  });
  await server.listen();
  return server;
}

async function untilInterrupted(server: ViteDevServer): Promise<number> {
  await new Promise<void>((resolve) => {
    process.once('SIGINT', resolve);
    process.once('SIGTERM', resolve);
  });
  await server.close();
  return 0;
}

/** npm run dev: the comparison pages. npm run system -- <name>: one
 * example's system page, as `design-bench dev examples/<name>`. */
export async function bench(argv: string[]): Promise<number> {
  const at = argv.indexOf('--port');
  const port = at >= 0 ? Number(argv[at + 1]) : undefined;
  const args = at >= 0 ? argv.filter((_, i) => i !== at && i !== at + 1)
    : argv;
  if (args[0] === 'system') {
    const name = args[1];
    if (!name) {
      console.error('Usage: npm run system -- <example name>');
      return 1;
    }
    let dirs;
    try {
      [dirs] = exampleProjects(REPO_ROOT, [name]);
    } catch (e) {
      console.error((e as Error).message);
      return 1;
    }
    const server = await startDev(dirs.root, port);
    server.printUrls();
    const base = server.resolvedUrls?.local[0] ?? '/';
    console.log(`  system page: ${base}system/`);
    for (const l of previewLines(dirs, base)) console.log(l);
    return untilInterrupted(server);
  }
  const server = await startBench(port);
  server.printUrls();
  return untilInterrupted(server);
}
