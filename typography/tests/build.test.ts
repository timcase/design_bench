import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildProject } from '../src/build.ts';
import { parseProject } from '../src/project.ts';

const INTER_ONLY = `faces:
  Inter:
    fallback: neo-grotesque
monospace: none
scale: 16px 1.2
scale mobile: 16px 1.125
steps: -2 +3
tier: minimum
styles:
  Headline L:
    step: +3
    weight: 700
  Headline M:
    step: +2
    weight: 600
  Body M:
    step: 0
    weight: 400
  Body S:
    step: -1
    weight: 400
  Label M:
    step: 0
    weight: 500
minimum size: ok
`;

function dirs() {
  const tmp = mkdtempSync(join(tmpdir(), 'typo-build-'));
  return {
    cacheDir: new URL('./fixtures/', import.meta.url),
    distDir: pathToFileURL(join(tmp, 'dist') + '/'),
    paletteDir: pathToFileURL(join(tmp, 'palettes') + '/'),
  };
}

describe('buildProject', () => {
  it('writes the CSS, pages and font files', { timeout: 60_000 }, async () => {
    const opts = dirs();
    await buildProject(parseProject('inter_only', INTER_ONLY), opts);
    const out = new URL('inter_only/', opts.distDir);
    for (const f of [
      'fonts.css',
      'tokens.css',
      'semantic.css',
      'base.css',
      'reference.html',
      'blog.html',
      'dashboard.html',
      'fonts/inter-variable.woff2',
      'fonts/inter-variable-italic.woff2',
    ]) {
      expect(existsSync(new URL(f, out)), f).toBe(true);
    }
  });

  it('asks for the palette to be built first', async () => {
    const opts = dirs();
    const p = parseProject('x', INTER_ONLY + 'palette: missing\n');
    await expect(buildProject(p, opts)).rejects.toThrow(
      /npm run build.*color_palettes|color_palettes.*npm run build/s,
    );
  });
});
