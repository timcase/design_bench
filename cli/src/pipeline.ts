import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ProjectDirs, ToolName } from '../../core/src/project.ts';
import { REGISTRY, type Tool, cssOrder } from './tools.ts';

export interface BuildResult {
  built: ToolName[];
  failed: { tool: ToolName; error: Error }[];
  /** Depend on a failed tool, so were not run. */
  skipped: ToolName[];
  /** Paths (relative to the project root) whose bytes changed. */
  changed: string[];
  notes: { tool: ToolName; notes: string[] }[];
}

/** Dependencies first; ties keep registry order. */
export function buildOrder(tools: Tool[] = REGISTRY): Tool[] {
  const names = new Set(tools.map((t) => t.name));
  const done = new Set<ToolName>();
  const out: Tool[] = [];
  while (out.length < tools.length) {
    const next = tools.find((t) => !done.has(t.name)
      && t.reads.every((r) => done.has(r) || !names.has(r)));
    if (!next) throw new Error('tool dependencies form a cycle');
    done.add(next.name);
    out.push(next);
  }
  return out;
}

/** The changed tools plus everything that reads them, transitively. */
export function affected(changed: ToolName[]): Tool[] {
  const hit = new Set<ToolName>(changed);
  for (const t of buildOrder()) {
    if (t.reads.some((r) => hit.has(r))) hit.add(t.name);
  }
  return buildOrder().filter((t) => hit.has(t.name));
}

function snapshot(dirs: ProjectDirs, tool: ToolName): Map<string, Buffer> {
  const root = fileURLToPath(dirs.root);
  const out = new Map<string, Buffer>();
  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else out.set(path.relative(root, p), fs.readFileSync(p));
    }
  };
  walk(path.join(fileURLToPath(dirs.stylesheetsDir), tool));
  return out;
}

/** Moves site/stylesheets/<tool>/ aside so the build writes a fresh folder:
 * files it no longer makes don't linger. drop() discards the old
 * folder after a success; restore() puts it back, byte for byte,
 * after a failure. */
function setAside(dirs: ProjectDirs, tool: ToolName) {
  const base = fileURLToPath(dirs.stylesheetsDir);
  const out = path.join(base, tool);
  const last = path.join(base, `.${tool}.last`);
  fs.rmSync(last, { recursive: true, force: true });
  const had = fs.existsSync(out);
  if (had) fs.renameSync(out, last);
  return {
    drop: () => fs.rmSync(last, { recursive: true, force: true }),
    restore: () => {
      fs.rmSync(out, { recursive: true, force: true });
      if (had) fs.renameSync(last, out);
    },
  };
}

export async function runBuild(
  dirs: ProjectDirs,
  tools: Tool[],
): Promise<BuildResult> {
  const result: BuildResult = {
    built: [], failed: [], skipped: [], changed: [], notes: [],
  };
  const bad = new Set<ToolName>();
  for (const tool of buildOrder(tools)) {
    if (tool.reads.some((r) => bad.has(r))) {
      bad.add(tool.name);
      result.skipped.push(tool.name);
      continue;
    }
    const before = snapshot(dirs, tool.name);
    const last = setAside(dirs, tool.name);
    try {
      result.notes.push({ tool: tool.name, notes: await tool.build(dirs) });
      result.built.push(tool.name);
      last.drop();
    } catch (e) {
      bad.add(tool.name);
      result.failed.push({ tool: tool.name, error: e as Error });
      last.restore();
    }
    const after = snapshot(dirs, tool.name);
    for (const k of new Set([...before.keys(), ...after.keys()])) {
      const a = before.get(k);
      const b = after.get(k);
      if (!a || !b || !a.equals(b)) result.changed.push(k);
    }
  }
  return result;
}

/** site/stylesheets/system.css: one @import per CSS file, in page link
 * order. */
export function writeSystemCss(dirs: ProjectDirs): void {
  fs.mkdirSync(fileURLToPath(dirs.stylesheetsDir), { recursive: true });
  const css = cssOrder().map((f) => `@import "./${f}";\n`).join('');
  fs.writeFileSync(new URL('system.css', dirs.stylesheetsDir), css);
}
