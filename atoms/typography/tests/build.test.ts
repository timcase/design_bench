import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { projectDirs } from '../../../core/src/project.ts';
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

const FIXTURES = new URL('./fixtures/', import.meta.url);

function setup() {
  const tmp = mkdtempSync(join(tmpdir(), 'typo-build-'));
  mkdirSync(join(tmp, 'config'));
  return {
    tmp,
    dirs: projectDirs(pathToFileURL(join(tmp, 'project') + '/')),
    cacheDir: FIXTURES,
  };
}

/** A font cache that starts empty, and a fetch that fills it. */
function emptyCache() {
  const dir = mkdtempSync(join(tmpdir(), 'typo-cache-'));
  const calls: string[] = [];
  const fetchFamily = async (family: string, cache: URL) => {
    calls.push(family);
    const slug = family.toLowerCase().replace(/\s+/g, '-');
    cpSync(new URL(`${slug}/`, FIXTURES), new URL(`${slug}/`, cache), {
      recursive: true,
    });
  };
  return { cacheDir: pathToFileURL(dir + '/'), calls, fetchFamily };
}

describe('buildProject', () => {
  it('writes CSS and fonts to dist and pages to .preview', {
    timeout: 60_000,
  }, async () => {
    const { dirs, cacheDir } = setup();
    await buildProject(parseProject('inter_only', INTER_ONLY), dirs, {
      cacheDir,
    });
    for (const f of [
      'fonts.css',
      'tokens.css',
      'semantic.css',
      'base.css',
      'fonts/inter-variable.woff2',
      'fonts/inter-variable-italic.woff2',
    ]) {
      const url = new URL(`site/stylesheets/typography/${f}`, dirs.root);
      expect(existsSync(url), f).toBe(true);
    }
    for (const f of ['reference', 'blog', 'dashboard']) {
      const url = new URL(`.preview/typography/${f}.html`, dirs.root);
      expect(existsSync(url), f).toBe(true);
    }
    const page = readFileSync(
      new URL('.preview/typography/blog.html', dirs.root),
      'utf8',
    );
    expect(page).toContain(
      'href="../../site/stylesheets/typography/tokens.css"');
    expect(page).not.toContain('site/stylesheets/color');
  });

  it('uses color semantic.css when the project has built it', {
    timeout: 60_000,
  }, async () => {
    const { dirs, cacheDir } = setup();
    mkdirSync(new URL('site/stylesheets/color/', dirs.root), {
      recursive: true,
    });
    writeFileSync(
      new URL('site/stylesheets/color/semantic.css', dirs.root),
      ':root {}',
    );
    await buildProject(parseProject('inter_only', INTER_ONLY), dirs, {
      cacheDir,
    });
    const page = readFileSync(
      new URL('.preview/typography/blog.html', dirs.root),
      'utf8',
    );
    expect(page).toContain('href="../../site/stylesheets/color/semantic.css"');
  });

  it('fetches a family missing from the cache, once', {
    timeout: 60_000,
  }, async () => {
    const { dirs } = setup();
    const { cacheDir, calls, fetchFamily } = emptyCache();
    await buildProject(parseProject('inter_only', INTER_ONLY), dirs, {
      cacheDir,
      fetchFamily,
    });
    expect(calls).toEqual(['Inter']);
    expect(
      existsSync(new URL('site/stylesheets/typography/tokens.css', dirs.root)),
    ).toBe(true);
  });

  it('says how to fetch when the fetch fails', async () => {
    const { dirs } = setup();
    const { cacheDir } = emptyCache();
    const fetchFamily = async () => {
      throw new Error('offline');
    };
    await expect(
      buildProject(parseProject('inter_only', INTER_ONLY), dirs, {
        cacheDir,
        fetchFamily,
      }),
    ).rejects.toThrow(/npx design-bench fetch "Inter".*fonts\/inter\//);
  });

  it('uses the project\'s fonts/<slug>/ and never fetches it', {
    timeout: 60_000,
  }, async () => {
    const { dirs } = setup();
    cpSync(new URL('inter/', FIXTURES), new URL('inter/', dirs.fontsDir), {
      recursive: true,
    });
    const { cacheDir, calls, fetchFamily } = emptyCache();
    const { system } = await buildProject(
      parseProject('inter_only', INTER_ONLY), dirs, { cacheDir, fetchFamily },
    );
    expect(calls).toEqual([]);
    expect(system.faces[0].facts.upright.href)
      .toContain(dirs.fontsDir.href);
    expect(existsSync(new URL(
      'site/stylesheets/typography/fonts/inter-variable.woff2', dirs.root,
    ))).toBe(true);
  });

  it('prefers the project\'s copy to the cache\'s', {
    timeout: 60_000,
  }, async () => {
    const { dirs, cacheDir } = setup();
    cpSync(new URL('inter/', FIXTURES), new URL('inter/', dirs.fontsDir), {
      recursive: true,
    });
    const { system } = await buildProject(
      parseProject('inter_only', INTER_ONLY), dirs, { cacheDir },
    );
    expect(system.faces[0].facts.upright.href)
      .toContain(dirs.fontsDir.href);
  });

  it('fails, without fetching, when the project folder has no fonts',
    async () => {
      const { dirs } = setup();
      mkdirSync(new URL('inter/', dirs.fontsDir), { recursive: true });
      const { cacheDir, calls, fetchFamily } = emptyCache();
      await expect(
        buildProject(parseProject('inter_only', INTER_ONLY), dirs, {
          cacheDir,
          fetchFamily,
        }),
      ).rejects.toThrow(/no upright font file for "Inter"/);
      expect(calls).toEqual([]);
    });
});
