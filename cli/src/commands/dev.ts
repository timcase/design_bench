import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { type ViteDevServer, createServer } from 'vite';
import {
  type ProjectDirs, REPO_ROOT, TOOLS, projectDirs,
} from '../../../core/src/project.ts';
import { designBench } from '../vite-plugin.ts';

/** Builds everything once, then serves the project folder with Vite
 * (the build runs in the plugin's configureServer). Resolves once the
 * server is listening. */
export async function startDev(
  root: URL,
  port = 5173,
): Promise<ViteDevServer> {
  const dirs = projectDirs(root);
  const dir = fileURLToPath(root);
  const server = await createServer({
    configFile: false,
    root: dir,
    appType: 'mpa',
    plugins: [designBench(dirs)],
    server: {
      port,
      fs: { allow: [dir, fileURLToPath(REPO_ROOT)] },
      watch: {
        ignored: [
          path.join(dir, 'dist/**'), path.join(dir, '.preview/**'),
          path.join(dir, 'site/stylesheets/**'),
        ],
      },
    },
  });
  await server.listen();
  return server;
}

/** One line per tool with pages in .preview/<tool>/: their URLs. */
export function previewLines(dirs: ProjectDirs, base: string): string[] {
  const root = fileURLToPath(dirs.previewDir);
  const lines: string[] = [];
  for (const tool of TOOLS) {
    const dir = path.join(root, tool);
    if (!fs.existsSync(dir)) continue;
    const pages = fs.readdirSync(dir).filter((f) => f.endsWith('.html'))
      .sort().map((f) => `${base}preview/${tool}/${f}`);
    if (pages.length) lines.push(`  ${tool} preview: ${pages.join(' ')}`);
  }
  return lines;
}

/** design-bench dev [dir] [--port n]: runs until interrupted. */
export async function dev(args: string[]): Promise<number> {
  const at = args.indexOf('--port');
  const port = at >= 0 ? Number(args[at + 1]) : undefined;
  const rest = at >= 0 ? args.filter((_, i) => i !== at && i !== at + 1)
    : args;
  const dir = path.resolve(rest[0] ?? '.');
  const server = await startDev(pathToFileURL(dir + '/'), port);
  server.printUrls();
  const base = server.resolvedUrls?.local[0] ?? '/';
  console.log(`  system page: ${base}system/`);
  console.log(`  starter kit: ${base}site/`);
  for (const l of previewLines(projectDirs(pathToFileURL(dir + '/')), base)) {
    console.log(l);
  }
  await new Promise<void>((resolve) => {
    process.once('SIGINT', resolve);
    process.once('SIGTERM', resolve);
  });
  await server.close();
  return 0;
}
