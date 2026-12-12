import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { REPO_ROOT, projectDirs } from '../../../core/src/project.ts';
import { REGISTRY } from '../tools.ts';

const SCRIPTS = {
  scaffold: 'design-bench scaffold',
  build: 'design-bench build',
  dev: 'design-bench dev',
};
const IGNORES = ['dist/', '.preview/', 'site/stylesheets/'];

/** Escapes text for an HTML element's content. */
const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Writes config/ from each tool's template, a starter site/index.html
 * titled with the folder name, site/styles.css and site/script.js (each
 * unless it exists), package.json scripts and .gitignore lines. Throws,
 * changing nothing, if config/ already exists or package.json doesn't
 * parse. A scaffold, build or dev script that differs from ours is kept,
 * with a warning. */
export function init(root: URL): { wrote: string[]; warnings: string[] } {
  const base = fileURLToPath(root);
  const configDir = path.join(base, 'config');
  if (fs.existsSync(configDir)) {
    throw new Error('config/ already exists; nothing changed');
  }
  const pkgFile = path.join(base, 'package.json');
  const existed = fs.existsSync(pkgFile);
  let pkg: { scripts?: Record<string, string> } = {};
  if (existed) {
    try {
      pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
    } catch (e) {
      throw new Error(
        `package.json: ${(e as Error).message}; nothing changed`);
    }
  }

  const wrote: string[] = [];
  const warnings: string[] = [];
  fs.mkdirSync(configDir, { recursive: true });
  for (const { name } of REGISTRY) {
    const src = fileURLToPath(
      new URL(`atoms/${name}/template.yaml`, REPO_ROOT));
    fs.copyFileSync(src, path.join(configDir, `${name}.yaml`));
    wrote.push(`config/${name}.yaml`);
  }

  const name = escapeHtml(projectDirs(root).name);
  const starter = {
    'index.html': 'site.html', 'styles.css': 'site.css',
    'script.js': 'site.js',
  };
  for (const [file, template] of Object.entries(starter)) {
    const dest = path.join(base, 'site', file);
    if (fs.existsSync(dest)) continue;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const text = fs.readFileSync(
      new URL(`../../templates/${template}`, import.meta.url), 'utf8');
    fs.writeFileSync(dest, text.replaceAll('{{name}}', name));
    wrote.push(`site/${file}`);
  }

  const scripts = { ...pkg.scripts };
  let added = false;
  for (const [k, v] of Object.entries(SCRIPTS)) {
    if (scripts[k] === undefined) {
      scripts[k] = v;
      added = true;
    } else if (scripts[k] !== v) {
      warnings.push(`kept scripts.${k} "${scripts[k]}"; ` +
        `design-bench expects "${v}"`);
    }
  }
  if (added || !existed) {
    pkg.scripts = scripts;
    fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2) + '\n');
    wrote.push('package.json');
  }

  const giFile = path.join(base, '.gitignore');
  const have = fs.existsSync(giFile) ? fs.readFileSync(giFile, 'utf8') : '';
  const lines = have.split('\n').map((l) => l.trim());
  const missing = IGNORES.filter((l) => !lines.includes(l));
  if (missing.length) {
    const sep = have === '' || have.endsWith('\n') ? '' : '\n';
    fs.writeFileSync(giFile, have + sep + missing.join('\n') + '\n');
    wrote.push('.gitignore');
  }
  return { wrote, warnings };
}

/** design-bench init [dir]: returns the process exit code. */
export function initCommand(args: string[]): number {
  const dir = path.resolve(args[0] ?? '.');
  fs.mkdirSync(dir, { recursive: true });
  try {
    const { wrote, warnings } = init(pathToFileURL(dir + '/'));
    for (const w of wrote) console.log(`wrote ${w}`);
    for (const w of warnings) console.warn(`warning: ${w}`);
    console.log('next: edit config/*.yaml, then npm run scaffold');
    return 0;
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
}
