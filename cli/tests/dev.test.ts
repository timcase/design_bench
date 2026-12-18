import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { ViteDevServer } from 'vite';
import { REPO_ROOT, projectDirs } from '../../core/src/project.ts';
import { previewLines, startDev } from '../src/commands/dev.ts';

const example = fileURLToPath(new URL('examples/corpo/', REPO_ROOT));
const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-dev-'));
const tmp = path.join(parent, 'corpo');
fs.cpSync(example, tmp, { recursive: true });
const at = (p: string) => path.join(tmp, p);

let server: ViteDevServer;
let base: string;
const messages: { type: string; path?: string }[] = [];
let socket: WebSocket;

/** Polls until check() is truthy, or fails after ms. */
const until = async (what: string, check: () => unknown, ms = 5000) => {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) assert.fail(`timed out waiting for ${what}`);
    await new Promise((r) => setTimeout(r, 50));
  }
};

// What the server prints, kept off the test output.
const printed: string[] = [];
const consoleMethods = ['log', 'info', 'warn', 'error'] as const;
const saved = consoleMethods.map((m) => console[m]);

before(async () => {
  for (const m of consoleMethods) {
    console[m] = (...a: unknown[]) => { printed.push(a.join(' ')); };
  }
  server = await startDev(pathToFileURL(tmp + '/'), 0);
  const addr = server.httpServer!.address();
  if (!addr || typeof addr === 'string') throw new Error('no port');
  base = `http://localhost:${addr.port}`;
  const token = server.config.webSocketToken;
  socket = new WebSocket(`ws://localhost:${addr.port}/?token=${token}`,
    'vite-hmr');
  socket.onmessage = (e) => messages.push(JSON.parse(String(e.data)));
  await new Promise((r, j) => { socket.onopen = r; socket.onerror = j; });
});

after(async () => {
  socket?.close();
  await server?.close();
  fs.rmSync(parent, { recursive: true, force: true });
  consoleMethods.forEach((m, i) => { console[m] = saved[i]; });
});

test('/site/system/ serves the same page as /system/', async () => {
  const a = await (await fetch(`${base}/site/system/`)).text();
  const r = await fetch(`${base}/site/system`, { redirect: 'manual' });
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), '/site/system/');
  assert.match(a, /<title>Corpo · Design system<\/title>/);
});

test('/system/ serves the design-system page', async () => {
  const r = await fetch(`${base}/system/`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /Corpo · Design system/);
  assert.match(html, /\/@vite\/client/);
});

test('/site/stylesheets/system.css is served', async () => {
  const r = await fetch(`${base}/site/stylesheets/system.css`);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type') ?? '', /text\/css/);
  // Imports carry a build stamp in dev, so a swapped system.css
  // can't reuse imported sheets from the browser cache.
  assert.match(await r.text(),
    /@import "\.\/color\/tokens\.css\?v=\d+";/);
});

test('/site/ is the starter kit, served by Vite', async () => {
  const r = await fetch(`${base}/site/`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /\/@vite\/client/);
  assert.match(html, /href="stylesheets\/system\.css"/);
});

test('/site/ without site/index.html explains what to create',
  async () => {
    fs.renameSync(at('site/index.html'), at('site/away.html'));
    try {
      const r = await fetch(`${base}/site/`);
      assert.equal(r.status, 404);
      assert.match(r.headers.get('content-type') ?? '', /text\/html/);
      const html = await r.text();
      assert.match(html, /site\/index\.html/);
      assert.match(html, /stylesheets\/system\.css/);
    } finally {
      fs.renameSync(at('site/away.html'), at('site/index.html'));
    }
  });

test('/site and /system redirect to their trailing-slash pages',
  async () => {
    for (const p of ['site', 'system']) {
      const r = await fetch(`${base}/${p}?x=1`, { redirect: 'manual' });
      assert.equal(r.status, 302);
      assert.equal(r.headers.get('location'), `/${p}/?x=1`);
    }
  });

test('dev lists the preview pages, one line per tool', () => {
  const dirs = projectDirs(pathToFileURL(tmp + '/'));
  fs.mkdirSync(at('.preview/motion'), { recursive: true });
  const lines = previewLines(dirs, 'http://h/');
  const color = lines.find((l) => /^ {2}color preview: /.test(l));
  assert.ok(color, lines.join('\n'));
  assert.match(color, /http:\/\/h\/preview\/color\/swatches\.html/);
  const tools = lines.map((l) => l.trim().split(' ')[0]);
  assert.equal(new Set(tools).size, tools.length);
  assert.ok(!tools.includes('motion'), lines.join('\n'));
});

test('generated CSS is served as plain CSS, even to fetch()',
  async () => {
    const r = await fetch(`${base}/site/stylesheets/color/semantic.css`);
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type') ?? '', /text\/css/);
    assert.equal(await r.text(), fs.readFileSync(
      at('site/stylesheets/color/semantic.css'), 'utf8'));
  });

test('/preview/<tool>/<file> serves .preview/', async () => {
  const r = await fetch(`${base}/preview/color/swatches.html`);
  assert.equal(r.status, 200);
  assert.match(await r.text(), /<html/i);
});

test('a config save rebuilds only the tools it reaches', async () => {
  const spacing = at('site/stylesheets/spacing/tokens.css');
  const color = at('site/stylesheets/color/tokens.css');
  const before = fs.readFileSync(spacing, 'utf8');
  const colorTime = fs.statSync(color).mtimeMs;
  const cfg = at('config/spacing.yaml');
  const text = fs.readFileSync(cfg, 'utf8');
  const next = /^density:/m.test(text)
    ? text.replace(/^density:.*$/m, 'density: spacious')
    : `${text}\ndensity: spacious\n`;
  assert.notEqual(next, text);
  messages.length = 0;
  printed.length = 0;
  fs.writeFileSync(cfg, next);
  await until('spacing tokens to change',
    () => fs.readFileSync(spacing, 'utf8') !== before);
  assert.equal(fs.statSync(color).mtimeMs, colorTime);
  await until('a css-update', () => messages.some((m) =>
    m.type === 'update'));
  const upd = messages.find((m) => m.type === 'update') as unknown as
    { updates: { path: string }[] };
  assert.ok(upd.updates.some((u) =>
    u.path === '/site/stylesheets/spacing/tokens.css'),
  JSON.stringify(upd));
  // Writing site/stylesheets/ must not trigger another rebuild.
  await new Promise((r) => setTimeout(r, 1000));
  assert.equal(printed.filter((l) => /rebuilt /.test(l)).length, 1,
    printed.join('\n'));
  await until('a /system/ reload', () => messages.some((m) =>
    m.type === 'full-reload' && m.path === '/system/index.html'));
});

test('a project linking /dist/ is warned before and after the '
  + 'startup summary', async () => {
  const old = path.join(parent, 'old');
  fs.cpSync(example, old, { recursive: true });
  fs.writeFileSync(path.join(old, 'site/index.html'),
    '<link rel="stylesheet" href="/dist/system.css">\n');
  printed.length = 0;
  const s = await startDev(pathToFileURL(old + '/'), 0);
  await s.close();
  const warn = (l: string) => l.includes('site/index.html links /dist/');
  const at = printed.map((l, i) => warn(l) ? i : -1).filter((i) => i >= 0);
  const summary = printed.findIndex((l) => /scaffolded \d+ of/.test(l));
  assert.equal(at.length, 2, printed.join('\n'));
  assert.ok(at[0] < summary && summary < at[1], printed.join('\n'));
});

test('a broken config shows an error and keeps the server up',
  async () => {
    const cfg = at('config/typography.yaml');
    const good = fs.readFileSync(cfg, 'utf8');
    const tokens = at('site/stylesheets/typography/tokens.css');
    const before = fs.readFileSync(tokens, 'utf8');
    messages.length = 0;
    printed.length = 0;
    fs.writeFileSync(cfg, 'scale: [\n');
    await until('an error message', () => messages.some((m) =>
      m.type === 'error'));
    assert.ok(printed.some((l) => /^typography: /.test(l)
      && /flow sequence|scale/i.test(l)), printed.join('\n'));
    const r = await fetch(`${base}/system/`);
    assert.equal(r.status, 200);
    assert.equal(fs.readFileSync(tokens, 'utf8'), before);
    messages.length = 0;
    fs.writeFileSync(cfg, good);
    await until('a full reload', () => messages.some((m) =>
      m.type === 'full-reload'));
  });

test('the overlay stays while any tool is still broken', async () => {
  const motion = at('config/motion.yaml');
  const good = fs.readFileSync(motion, 'utf8');
  messages.length = 0;
  fs.writeFileSync(motion, 'motion: [\n');
  await until('an error message', () => messages.some((m) =>
    m.type === 'error'));

  // An unrelated tool builds fine; motion is still broken.
  messages.length = 0;
  printed.length = 0;
  fs.appendFileSync(at('config/layout.yaml'), '\n# touched\n');
  await until('layout to rebuild', () =>
    printed.some((l) => /rebuilt layout/.test(l)));
  await until('the error again', () => messages.some((m) =>
    m.type === 'error'));
  const err = messages.find((m) => m.type === 'error') as
    unknown as { err: { message: string } };
  assert.match(err.err.message, /motion/);

  // A page that (re)connects meanwhile is shown the error too.
  const addr = server.httpServer!.address() as { port: number };
  const late: { type: string }[] = [];
  const ws = new WebSocket(`ws://localhost:${addr.port}/?token=` +
    server.config.webSocketToken, 'vite-hmr');
  ws.onmessage = (e) => late.push(JSON.parse(String(e.data)));
  try {
    await until('the error on connect', () =>
      late.some((m) => m.type === 'error'));
  } finally {
    ws.close();
  }

  // Fixing motion clears it: a reload, and no error after it.
  messages.length = 0;
  printed.length = 0;
  fs.writeFileSync(motion, good);
  await until('motion to rebuild', () =>
    printed.some((l) => /rebuilt motion/.test(l)));
  await until('a full reload', () => messages.some((m) =>
    m.type === 'full-reload'));
  await new Promise((r) => setTimeout(r, 200));
  assert.ok(!messages.some((m) => m.type === 'error'),
    JSON.stringify(messages));
});

test('saves close together make one rebuild', async () => {
  printed.length = 0;
  for (const t of ['radius', 'borders']) {
    fs.appendFileSync(at(`config/${t}.yaml`), '\n# touched\n');
  }
  await until('a rebuild', () => printed.some((l) => /rebuilt/.test(l)));
  await new Promise((r) => setTimeout(r, 300));
  const runs = printed.filter((l) => /rebuilt/.test(l));
  assert.equal(runs.length, 1, runs.join('\n'));
  assert.match(runs[0], /radius/);
  assert.match(runs[0], /borders/);
});

test('a throw after a build does not stop later rebuilds', async () => {
  const send = server.ws.send;
  let thrown = 0;
  server.ws.send = (() => {
    thrown++;
    throw new Error('boom');
  }) as typeof send;
  printed.length = 0;
  try {
    fs.appendFileSync(at('config/radius.yaml'), '\n# again\n');
    await until('the throw', () => thrown > 0);
  } finally {
    server.ws.send = send;
  }
  await until('the throw to be logged', () =>
    printed.some((l) => /boom/.test(l)));
  printed.length = 0;
  fs.appendFileSync(at('config/borders.yaml'), '\n# again\n');
  await until('a later rebuild', () =>
    printed.some((l) => /rebuilt .*borders/.test(l)));
});

test('a font saved in fonts/<slug>/ rebuilds typography', async () => {
  printed.length = 0;
  const fixture = new URL('atoms/typography/tests/fixtures/inter/',
    REPO_ROOT);
  fs.cpSync(fileURLToPath(fixture), at('fonts/inter'), { recursive: true });
  await until('typography to rebuild', () =>
    printed.some((l) => /rebuilt typography/.test(l)), 60_000);
});
