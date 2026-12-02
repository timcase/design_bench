// Responsive layout in a real browser (jsdom has no layout engine).
// Starts a Vite dev server and drives the system Chrome through
// puppeteer-core. Skipped, with a message, when Chrome is not found.

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import puppeteer, { type Browser, type Page } from 'puppeteer-core';
import { createServer, type ViteDevServer } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { defaultSettings } from '../src/generator/types';
import { previewHash } from '../src/ui/state';

const CHROME = [
  process.env.CHROME_PATH,
  '/bin/google-chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p): p is string => !!p && existsSync(p));

if (!CHROME) {
  console.warn('layout.browser.test: Chrome not found; layout tests skipped');
}

const gen = { settings: defaultSettings, seed: 'layout-1', selected: 0 };

describe.skipIf(!CHROME)('responsive specimen in a real browser', () => {
  let server: ViteDevServer;
  let browser: Browser;
  let base: string;

  beforeAll(async () => {
    server = await createServer({
      root: resolve(__dirname, '..'),
      logLevel: 'silent',
      server: { port: 0, strictPort: false },
    });
    await server.listen();
    const address = server.httpServer!.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    base = `http://localhost:${port}/`;
    browser = await puppeteer.launch({
      executablePath: CHROME,
      headless: true,
      args: ['--no-sandbox'],
    });
  }, 60_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  async function open(hash: string, width: number): Promise<Page> {
    const page = await browser.newPage();
    await page.setViewport({ width, height: 900 });
    await page.goto(base + hash, { waitUntil: 'networkidle0' });
    await page.waitForSelector('.sp-root');
    await new Promise((r) => setTimeout(r, 150));
    return page;
  }

  /** Horizontal overflow of the page and of each specimen, in px. */
  const overflow = (page: Page) =>
    page.evaluate(() => {
      const doc = document.documentElement;
      const specimens = [...document.querySelectorAll<HTMLElement>('.sp-root')];
      const outside = specimens.map((sp) => {
        const edge = sp.getBoundingClientRect().right + 0.5;
        return [...sp.querySelectorAll('*')].filter(
          (e) => e.getBoundingClientRect().right > edge,
        ).length;
      });
      return {
        page: doc.scrollWidth - doc.clientWidth,
        specimen: Math.max(
          ...specimens.map((s) => s.scrollWidth - s.clientWidth),
        ),
        elementsOutside: Math.max(...outside),
      };
    });

  for (const width of [1280, 390]) {
    it(`single desktop view at ${width}px does not overflow`, async () => {
      const page = await open(
        previewHash('fresh', gen, 'single', 'desktop'),
        width,
      );
      expect(await overflow(page)).toEqual({
        page: 0,
        specimen: 0,
        elementsOutside: 0,
      });
      await page.close();
    }, 30_000);

    it(`mobile frame at ${width}px does not overflow`, async () => {
      const page = await open(
        previewHash('pop', gen, 'single', 'mobile'),
        width,
      );
      expect(await overflow(page)).toEqual({
        page: 0,
        specimen: 0,
        elementsOutside: 0,
      });
      const layout = await page.evaluate(() => ({
        nav: getComputedStyle(document.querySelector('.sp-nav')!).display,
        menu: getComputedStyle(document.querySelector('.sp-menu')!).display,
        width: document.querySelector('.sp-root')!.clientWidth,
      }));
      expect(layout.nav).toBe('none');
      expect(layout.menu).toBe('flex');
      expect(layout.width).toBeLessThanOrEqual(390);
      await page.close();
    }, 30_000);

    it(`compare view at ${width}px scales tiles uniformly`, async () => {
      const page = await open(previewHash('heritage', gen, 'compare'), width);
      expect((await overflow(page)).page).toBe(0);
      const tiles = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('.scaled')].map((t) => {
          const inner = t.firstElementChild as HTMLElement;
          const m = new DOMMatrix(getComputedStyle(inner).transform);
          return {
            sx: m.a,
            sy: m.d,
            ratio: t.getBoundingClientRect().height / t.clientWidth,
            designRatio: inner.offsetHeight / inner.offsetWidth,
          };
        }),
      );
      expect(tiles).toHaveLength(4);
      for (const t of tiles) {
        expect(t.sx).toBeCloseTo(t.sy, 6);
        // Tile proportions match the unscaled design (no distortion).
        expect(Math.abs(t.ratio - t.designRatio)).toBeLessThan(0.01);
      }
      const scales = tiles.map((t) => t.sx);
      expect(Math.max(...scales) - Math.min(...scales)).toBeLessThan(1e-6);
      await page.close();
    }, 30_000);
  }
});
