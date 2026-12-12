import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync }
  from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { projectDirs } from '../../../core/src/project.ts';
import { buildColor } from '../src/build.ts';

const CORPO = readFileSync(
  new URL('../../../examples/corpo/config/color.yaml', import.meta.url),
  'utf8',
);

function project(): { root: string; dirs: ReturnType<typeof projectDirs> } {
  const root = mkdtempSync(join(tmpdir(), 'color-'));
  mkdirSync(join(root, 'config'));
  writeFileSync(join(root, 'config', 'color.yaml'), CORPO);
  return { root, dirs: projectDirs(pathToFileURL(root + '/')) };
}

describe('buildColor', () => {
  it('writes the token files and keeps html out of dist', () => {
    const { root, dirs } = project();
    const { warnings } = buildColor(dirs, { minimums: true });
    expect(Array.isArray(warnings)).toBe(true);
    const out = readdirSync(join(root, 'site', 'stylesheets', 'color')).sort();
    expect(out).toEqual(['semantic.css', 'tokens.css']);
    const preview = readdirSync(join(root, '.preview', 'color')).sort();
    expect(preview).toEqual(['dashboard.html', 'swatches.html']);
  });

  it('links preview pages to the css in site/stylesheets', () => {
    const { root, dirs } = project();
    buildColor(dirs, { minimums: true });
    const html = (f: string) =>
      readFileSync(join(root, '.preview', 'color', f), 'utf8');
    expect(html('dashboard.html')).toContain(
      'href="../../site/stylesheets/color/semantic.css"',
    );
    expect(html('swatches.html')).toContain(
      'href="../../site/stylesheets/color/tokens.css"',
    );
  });

  it('throws when the project has no color config', () => {
    const root = mkdtempSync(join(tmpdir(), 'color-'));
    mkdirSync(join(root, 'config'));
    const dirs = projectDirs(pathToFileURL(root + '/'));
    expect(() => buildColor(dirs, { minimums: true })).toThrow(
      /no config\/color.yaml/,
    );
  });
});
